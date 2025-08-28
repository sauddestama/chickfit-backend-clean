const express = require('express');
const router = express.Router();
const { authenticateToken, requireVeterinarian } = require('../middleware/auth');
const { executeQuery } = require('../config/database');

// Get user's prescriptions
router.get('/:userId', authenticateToken, async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        
        // Check authorization
        if (req.user.id !== userId && req.user.role !== 'administrator') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const query = `
            SELECT 
                p.id,
                p.medicine,
                p.usage_instructions,
                p.notes,
                p.status,
                p.created_at,
                d.label as diagnosis_label,
                doc.name as doctor_name
            FROM prescriptions p
            LEFT JOIN users doc ON p.doctor_id = doc.id
            LEFT JOIN diagnoses d ON p.diagnosis_id = d.id
            WHERE p.farmer_id = ?
            ORDER BY p.created_at DESC
        `;

        const result = await executeQuery(query, [userId]);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch prescriptions'
            });
        }

        res.status(200).json({
            success: true,
            data: { prescriptions: result.data }
        });

    } catch (error) {
        console.error('Get prescriptions error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Request prescription by farmer (step 1: farmer selects diagnosis and requests prescription)
router.post('/request', authenticateToken, async (req, res) => {
    try {
        const { diagnosis_id } = req.body;
        const farmer_id = req.user.id;

        // Check if user is farmer
        if (req.user.role !== 'farmer') {
            return res.status(403).json({
                success: false,
                message: 'Only farmers can request prescriptions'
            });
        }

        // Verify diagnosis belongs to this user
        const diagnosisCheck = `
            SELECT id, label FROM diagnoses 
            WHERE id = ? AND user_id = ?
        `;
        
        const diagnosisResult = await executeQuery(diagnosisCheck, [diagnosis_id, farmer_id]);
        if (!diagnosisResult.success || diagnosisResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Diagnosis not found or does not belong to you'
            });
        }

        // Check if prescription already exists for this diagnosis
        const existingCheck = `
            SELECT id FROM prescriptions 
            WHERE diagnosis_id = ? AND farmer_id = ?
        `;
        
        const existingResult = await executeQuery(existingCheck, [diagnosis_id, farmer_id]);
        if (existingResult.success && existingResult.data.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Prescription request already exists for this diagnosis'
            });
        }

        // Create prescription request with 'waiting' status
        const query = `
            INSERT INTO prescriptions (diagnosis_id, farmer_id, status, created_at)
            VALUES (?, ?, 'waiting', NOW())
        `;

        const result = await executeQuery(query, [diagnosis_id, farmer_id]);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to request prescription'
            });
        }

        res.status(201).json({
            success: true,
            message: 'Prescription requested successfully. Please wait for veterinarian to provide the prescription.',
            data: { prescription_id: result.data.insertId }
        });

    } catch (error) {
        console.error('Request prescription error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get waiting prescription requests for veterinarians
router.get('/waiting/all', authenticateToken, requireVeterinarian, async (req, res) => {
    try {
        const query = `
            SELECT 
                p.id,
                p.diagnosis_id,
                p.farmer_id,
                p.status,
                p.created_at,
                d.label as diagnosis_label,
                d.confidence,
                f.name as farmer_name,
                f.email as farmer_email,
                i.filename as image_filename,
                i.path as image_path
            FROM prescriptions p
            JOIN diagnoses d ON p.diagnosis_id = d.id
            JOIN users f ON p.farmer_id = f.id
            JOIN images i ON d.image_id = i.id
            WHERE p.status = 'waiting'
            ORDER BY p.created_at ASC
        `;

        const result = await executeQuery(query);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch pending prescriptions'
            });
        }

        const prescriptions = result.data.map(prescription => ({
            id: prescription.id,
            diagnosis_id: prescription.diagnosis_id,
            farmer_id: prescription.farmer_id,
            status: prescription.status,
            created_at: prescription.created_at,
            diagnosis: {
                label: prescription.diagnosis_label,
                confidence: prescription.confidence
            },
            farmer: {
                name: prescription.farmer_name,
                email: prescription.farmer_email
            },
            image: {
                filename: prescription.image_filename,
                url: `https://storage.googleapis.com/${process.env.GOOGLE_CLOUD_BUCKET}/${prescription.image_path}`
            }
        }));

        res.status(200).json({
            success: true,
            data: { waiting_prescriptions: prescriptions }
        });

    } catch (error) {
        console.error('Get pending prescriptions error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Provide prescription by veterinarian (step 2: vet fills prescription details)
router.put('/:id/provide', authenticateToken, requireVeterinarian, async (req, res) => {
    try {
        const prescriptionId = parseInt(req.params.id);
        const { medicine, usage_instructions, notes } = req.body;
        const doctor_id = req.user.id;

        // Check if prescription exists and is waiting
        const checkQuery = `
            SELECT id, status FROM prescriptions 
            WHERE id = ? AND status = 'waiting'
        `;
        
        const checkResult = await executeQuery(checkQuery, [prescriptionId]);
        if (!checkResult.success || checkResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Waiting prescription not found'
            });
        }

        // Update prescription with medicine details and change status to 'approved'
        const updateQuery = `
            UPDATE prescriptions 
            SET doctor_id = ?, medicine = ?, usage_instructions = ?, notes = ?, status = 'approved'
            WHERE id = ?
        `;

        const result = await executeQuery(updateQuery, [doctor_id, medicine, usage_instructions, notes, prescriptionId]);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to provide prescription'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Prescription provided successfully. Farmer has been notified.'
        });

    } catch (error) {
        console.error('Provide prescription error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get prescription by ID
router.get('/detail/:id', authenticateToken, async (req, res) => {
    try {
        const prescriptionId = parseInt(req.params.id);
        
        const query = `
            SELECT 
                p.id,
                p.farmer_id,
                p.medicine,
                p.usage_instructions,
                p.notes,
                p.status,
                p.created_at,
                d.label as diagnosis_label,
                d.confidence,
                doc.name as doctor_name,
                f.name as farmer_name,
                i.filename as image_filename,
                i.path as image_path
            FROM prescriptions p
            LEFT JOIN users doc ON p.doctor_id = doc.id
            LEFT JOIN diagnoses d ON p.diagnosis_id = d.id
            LEFT JOIN users f ON p.farmer_id = f.id
            LEFT JOIN images i ON d.image_id = i.id
            WHERE p.id = ?
        `;

        const result = await executeQuery(query, [prescriptionId]);
        if (!result.success || result.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Prescription not found'
            });
        }

        const prescription = result.data[0];
        
        // Check authorization
        if (req.user.role !== 'administrator' && 
            req.user.role !== 'veterinarian' && 
            req.user.id !== prescription.farmer_id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const prescriptionData = {
            id: prescription.id,
            medicine: prescription.medicine,
            usage_instructions: prescription.usage_instructions,
            notes: prescription.notes,
            status: prescription.status,
            created_at: prescription.created_at,
            diagnosis: {
                label: prescription.diagnosis_label,
                confidence: prescription.confidence
            },
            doctor_name: prescription.doctor_name,
            farmer_name: prescription.farmer_name
        };

        if (prescription.image_path) {
            prescriptionData.image = {
                filename: prescription.image_filename,
                url: `https://storage.googleapis.com/${process.env.GOOGLE_CLOUD_BUCKET}/${prescription.image_path}`
            };
        }

        res.status(200).json({
            success: true,
            data: { prescription: prescriptionData }
        });

    } catch (error) {
        console.error('Get prescription detail error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;
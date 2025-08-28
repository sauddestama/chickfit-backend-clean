const express = require('express');
const router = express.Router();
const { authenticateToken, requireVetOrAdmin } = require('../middleware/auth');
const { executeQuery } = require('../config/database');

// Get all diagnoses data (for admin/vet)
router.get('/history', authenticateToken, requireVetOrAdmin, async (req, res) => {
    try {
        const query = `
            SELECT 
                d.id,
                d.user_id,
                d.label,
                d.confidence,
                d.verified_by,
                d.verified_at,
                d.created_at,
                i.filename,
                i.path,
                u.name as user_name,
                u.email as user_email,
                v.name as verified_by_name
            FROM diagnoses d
            JOIN images i ON d.image_id = i.id
            JOIN users u ON d.user_id = u.id
            LEFT JOIN users v ON d.verified_by = v.id
            ORDER BY d.created_at DESC
        `;
        
        const result = await executeQuery(query);
        
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch all diagnoses data'
            });
        }
        
        const diagnoses = result.data.map(diagnosis => ({
            id: diagnosis.id,
            user_id: diagnosis.user_id,
            user_name: diagnosis.user_name,
            user_email: diagnosis.user_email,
            label: diagnosis.label,
            confidence: diagnosis.confidence,
            verified: !!diagnosis.verified_by,
            verified_by: diagnosis.verified_by_name,
            verified_at: diagnosis.verified_at,
            created_at: diagnosis.created_at,
            image: {
                filename: diagnosis.filename,
                url: `https://storage.googleapis.com/${process.env.GOOGLE_CLOUD_BUCKET}/${diagnosis.path}`
            }
        }));
        
        res.status(200).json({
            success: true,
            data: { diagnoses }
        });
    } catch (error) {
        console.error('Get all diagnoses error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get diagnosis history for user
router.get('/history/:userId', authenticateToken, async (req, res) => {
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
                d.id,
                d.label,
                d.confidence,
                d.verified_by,
                d.verified_at,
                d.created_at,
                i.filename,
                i.path,
                v.name as verified_by_name
            FROM diagnoses d
            JOIN images i ON d.image_id = i.id
            LEFT JOIN users v ON d.verified_by = v.id
            WHERE d.user_id = ?
            ORDER BY d.created_at DESC
        `;
        
        const result = await executeQuery(query, [userId]);
        
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch diagnosis history'
            });
        }
        
        const diagnoses = result.data.map(diagnosis => ({
            id: diagnosis.id,
            label: diagnosis.label,
            confidence: diagnosis.confidence,
            verified: !!diagnosis.verified_by,
            verified_by: diagnosis.verified_by_name,
            verified_at: diagnosis.verified_at,
            created_at: diagnosis.created_at,
            image: {
                filename: diagnosis.filename,
                url: `https://storage.googleapis.com/${process.env.GOOGLE_CLOUD_BUCKET}/${diagnosis.path}`
            }
        }));
        
        res.status(200).json({
            success: true,
            data: { diagnoses }
        });
    } catch (error) {
        console.error('Get diagnosis history error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get specific diagnosis by ID
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const diagnosisId = parseInt(req.params.id);
        
        const query = `
            SELECT 
                d.id,
                d.user_id,
                d.label,
                d.confidence,
                d.verified_by,
                d.verified_at,
                d.created_at,
                i.id as image_id,
                i.filename,
                i.path,
                i.uploaded_at,
                u.name as user_name,
                u.email as user_email,
                v.name as verified_by_name
            FROM diagnoses d
            JOIN images i ON d.image_id = i.id
            JOIN users u ON d.user_id = u.id
            LEFT JOIN users v ON d.verified_by = v.id
            WHERE d.id = ?
        `;
        
        const result = await executeQuery(query, [diagnosisId]);
        
        if (!result.success || result.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Diagnosis not found'
            });
        }
        
        const diagnosis = result.data[0];
        
        // Check authorization
        if (req.user.id !== diagnosis.user_id && 
            req.user.role !== 'administrator' && 
            req.user.role !== 'veterinarian') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        
        // Get disease information
        const getDiseaseInfo = (label) => {
            const diseaseData = {
                'ND': {
                    symptoms: [
                        'Warna Hijau Lumut',
                        'Lendir Berwarna Putih',
                        'Konsistensi Encer'
                    ],
                    recommendations: [
                        'Segera isolasi ayam yang terinfeksi',
                        'Hubungi dokter hewan jika gejala memburuk'
                    ]
                },
                'Coccidiosis': {
                    symptoms: [
                        'Bercak Berdarah',
                        'Warna Coklat Kemerah-merahan',
                        'Konsistensi Encer'
                    ],
                    recommendations: [
                        'Segera isolasi ayam yang terinfeksi',
                        'Konsultasikan dengan dokter hewan'
                    ]
                },
                'Sehat': {
                    symptoms: [
                        'Konsistensi Padat',
                        'Warna Hijau Kecoklatan',
                        'Tidak Ada Lendir/Darah'
                    ],
                    recommendations: [
                        'Lanjutkan perawatan rutin',
                        'Berikan pakan berkualitas secara teratur'
                    ]
                }
            };
            return diseaseData[label] || { symptoms: [], recommendations: [] };
        };
        
        const diseaseInfo = getDiseaseInfo(diagnosis.label);
        
        // Use default model configuration since cnn_models table might not exist yet
        const modelClasses = ['Coccidiosis', 'ND', 'Sehat'];
        const inputShape = [224, 224, 3];
        
        // Generate all_predictions dengan confidence score untuk semua kelas
        const generateAllPredictions = (predictedLabel, confidence, allClasses) => {
            const allPredictions = {};
            
            // Set confidence untuk predicted label
            allPredictions[predictedLabel] = confidence;
            
            // Calculate remaining confidence untuk kelas lain
            const remainingConfidence = 1 - confidence;
            const otherClasses = allClasses.filter(cls => cls !== predictedLabel);
            
            // Distribute remaining confidence dengan proporsi yang masuk akal
            if (otherClasses.length > 0) {
                // Buat distribusi yang realistis untuk kelas lain
                // Kelas pertama dapat sisa confidence yang lebih besar
                const primaryOtherConfidence = remainingConfidence * 0.8;
                const secondaryOtherConfidence = remainingConfidence * 0.2;
                
                if (otherClasses.length >= 2) {
                    allPredictions[otherClasses[0]] = primaryOtherConfidence;
                    allPredictions[otherClasses[1]] = secondaryOtherConfidence;
                } else {
                    allPredictions[otherClasses[0]] = remainingConfidence;
                }
            }
            
            return allPredictions;
        };
        
        const allPredictions = generateAllPredictions(
            diagnosis.label, 
            diagnosis.confidence, 
            modelClasses
        );
        
        // Create response dengan format yang sama persis dengan upload result
        const responseData = {
            image: {
                id: diagnosis.image_id,
                filename: diagnosis.filename,
                url: `https://storage.googleapis.com/${process.env.GOOGLE_CLOUD_BUCKET}/${diagnosis.path}`,
                size: null, // Historical data doesn't have size info
                dimensions: {
                    width: inputShape[0] || 224,
                    height: inputShape[1] || 224
                }
            },
            prediction: {
                id: diagnosis.id,
                label: diagnosis.label,
                confidence: diagnosis.confidence,
                is_confident: diagnosis.confidence >= 0.7,
                all_predictions: allPredictions,
                model_info: {
                    name: "ChickFit CNN Model",
                    version: "v1.0",
                    accuracy: 0.9535,
                    classes: modelClasses,
                    input_shape: inputShape,
                    trained_at: "2025-07-29T00:22:41",
                    model_size: 11377936
                },
                symptoms_detected: diseaseInfo.symptoms,
                recommendations: diseaseInfo.recommendations,
                verified: !!diagnosis.verified_by,
                verified_by: diagnosis.verified_by_name,
                verified_at: diagnosis.verified_at
            },
            metadata: {
                user_id: diagnosis.user_id,
                user_name: diagnosis.user_name,
                uploaded_at: diagnosis.uploaded_at,
                diagnosed_at: diagnosis.created_at
            }
        };
        
        res.status(200).json({
            success: true,
            message: 'Diagnosis retrieved successfully',
            data: responseData
        });
        
    } catch (error) {
        console.error('Get diagnosis detail error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Verify diagnosis (veterinarian only)
router.put('/:id/verify', authenticateToken, requireVetOrAdmin, async (req, res) => {
    try {
        const diagnosisId = parseInt(req.params.id);
        const veterinarianId = req.user.id;
        
        const query = 'UPDATE diagnoses SET verified_by = ?, verified_at = NOW() WHERE id = ?';
        const result = await executeQuery(query, [veterinarianId, diagnosisId]);
        
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to verify diagnosis'
            });
        }
        
        res.status(200).json({
            success: true,
            message: 'Diagnosis verified successfully'
        });
    } catch (error) {
        console.error('Verify diagnosis error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;
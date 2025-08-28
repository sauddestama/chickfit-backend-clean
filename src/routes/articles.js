const express = require('express');
const router = express.Router();
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { executeQuery } = require('../config/database');

// Get all published articles
router.get('/', async (req, res) => {
    try {
        const query = `
            SELECT 
                a.id,
                a.title,
                a.content,
                a.thumbnail_url,
                a.created_at,
                u.name as author_name
            FROM articles a
            JOIN users u ON a.admin_id = u.id
            WHERE a.published = TRUE
            ORDER BY a.created_at DESC
        `;

        const result = await executeQuery(query);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch articles'
            });
        }

        res.status(200).json({
            success: true,
            data: { articles: result.data }
        });

    } catch (error) {
        console.error('Get articles error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get specific article
router.get('/:id', async (req, res) => {
    try {
        const articleId = parseInt(req.params.id);

        const query = `
            SELECT 
                a.id,
                a.title,
                a.content,
                a.thumbnail_url,
                a.created_at,
                u.name as author_name
            FROM articles a
            JOIN users u ON a.admin_id = u.id
            WHERE a.id = ? AND a.published = TRUE
        `;

        const result = await executeQuery(query, [articleId]);
        if (!result.success || result.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Article not found'
            });
        }

        res.status(200).json({
            success: true,
            data: { article: result.data[0] }
        });

    } catch (error) {
        console.error('Get article error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all articles for admin (including unpublished)
router.get('/admin/all', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const query = `
            SELECT 
                a.id,
                a.title,
                a.content,
                a.thumbnail_url,
                a.published,
                a.created_at,
                u.name as author_name
            FROM articles a
            JOIN users u ON a.admin_id = u.id
            ORDER BY a.created_at DESC
        `;

        const result = await executeQuery(query);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch articles'
            });
        }

        res.status(200).json({
            success: true,
            data: { articles: result.data }
        });

    } catch (error) {
        console.error('Get all articles error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Create article (admin only)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { title, content, thumbnail_url, published = false } = req.body;
        const admin_id = req.user.id;

        const query = `
            INSERT INTO articles (admin_id, title, content, thumbnail_url, published, created_at)
            VALUES (?, ?, ?, ?, ?, NOW())
        `;

        const result = await executeQuery(query, [admin_id, title, content, thumbnail_url, published]);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to create article'
            });
        }

        res.status(201).json({
            success: true,
            message: 'Article created successfully',
            data: { article_id: result.data.insertId }
        });

    } catch (error) {
        console.error('Create article error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update article (admin only)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const articleId = parseInt(req.params.id);
        const { title, content, thumbnail_url, published } = req.body;

        // Check if article exists
        const checkQuery = 'SELECT id FROM articles WHERE id = ?';
        const checkResult = await executeQuery(checkQuery, [articleId]);
        
        if (!checkResult.success || checkResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Article not found'
            });
        }

        // Build update query dynamically
        const updateFields = [];
        const updateValues = [];

        if (title !== undefined) {
            updateFields.push('title = ?');
            updateValues.push(title);
        }
        if (content !== undefined) {
            updateFields.push('content = ?');
            updateValues.push(content);
        }
        if (thumbnail_url !== undefined) {
            updateFields.push('thumbnail_url = ?');
            updateValues.push(thumbnail_url);
        }
        if (published !== undefined) {
            updateFields.push('published = ?');
            updateValues.push(published);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields provided for update'
            });
        }

        updateValues.push(articleId);
        const updateQuery = `UPDATE articles SET ${updateFields.join(', ')} WHERE id = ?`;
        
        const result = await executeQuery(updateQuery, updateValues);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to update article'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Article updated successfully'
        });

    } catch (error) {
        console.error('Update article error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete article (admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const articleId = parseInt(req.params.id);

        // Check if article exists
        const checkQuery = 'SELECT id FROM articles WHERE id = ?';
        const checkResult = await executeQuery(checkQuery, [articleId]);
        
        if (!checkResult.success || checkResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Article not found'
            });
        }

        // Delete article
        const deleteQuery = 'DELETE FROM articles WHERE id = ?';
        const result = await executeQuery(deleteQuery, [articleId]);
        
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to delete article'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Article deleted successfully'
        });

    } catch (error) {
        console.error('Delete article error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;
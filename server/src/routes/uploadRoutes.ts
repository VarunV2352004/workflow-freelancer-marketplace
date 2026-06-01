import express from 'express';
import { handleFileUpload } from '../controllers/uploadController';
import { upload } from '../lib/storage';
import { protect } from '../middleware/auth';

const router = express.Router();

const validateFile = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }

    const MAX_SIZE = 5 * 1024 * 1024; // 5MB
    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

    if (req.file.size > MAX_SIZE) {
        return res.status(400).json({ message: 'File size too large. Max 5MB.' });
    }

    if (!ALLOWED_TYPES.includes(req.file.mimetype)) {
        return res.status(400).json({ message: 'Invalid file type. Allowed: JPEG, PNG, WEBP, PDF.' });
    }

    next();
};

router.post('/', protect, upload.single('file') as any, validateFile, handleFileUpload);

export default router;


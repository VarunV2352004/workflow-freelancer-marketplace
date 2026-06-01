import dotenv from 'dotenv';
import { httpServer } from './app';

dotenv.config();

const PORT = 5001; // Forced change to bypass stuck port 5000

httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});


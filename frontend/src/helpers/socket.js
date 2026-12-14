import { io } from 'socket.io-client';
import { BASE_URL } from '../utils/Constants.jsx';

// Một kết nối Socket.IO dùng chung cho cả trang quay thưởng và trang quản trị
export const socket = io(BASE_URL || undefined, { transports: ['websocket', 'polling'] });

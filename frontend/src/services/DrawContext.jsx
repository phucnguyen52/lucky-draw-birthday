import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { StateService } from './Services.jsx';
import { socket } from '../helpers/socket.js';

const DrawContext = createContext(null);
export const useDraw = () => useContext(DrawContext);

// Giữ dữ liệu real-time dùng chung: tự tải lại mỗi khi server phát 'data:changed'
export function DrawProvider({ children }) {
  const [state, setState] = useState({ prizes: [], employees: [], sounds: [], settings: {} });
  const [online, setOnline] = useState(socket.connected);

  const reload = useCallback(() => StateService.get().then(setState).catch(console.error), []);
  // Thông báo bằng react-hot-toast: notify(text) = thành công, notify(text, true) = lỗi, warn(text) = cảnh báo
  const notify = useCallback((text, isError) => (isError ? toast.error(text) : toast.success(text)), []);
  const warn = useCallback((text) => toast(text, { icon: '⚠️', duration: 5000 }), []);

  useEffect(() => {
    reload();
    const up = () => setOnline(true), down = () => setOnline(false);
    socket.on('data:changed', reload);
    socket.on('connect', reload);
    socket.on('connect', up);
    socket.on('disconnect', down);
    return () => {
      socket.off('data:changed', reload); socket.off('connect', reload);
      socket.off('connect', up); socket.off('disconnect', down);
    };
  }, [reload]);

  return <DrawContext.Provider value={{ state, online, reload, notify, warn, socket }}>{children}</DrawContext.Provider>;
}

import { useEffect, useRef, useState } from "react";

const MagneticButton = ({ children, className, onClick }) => {
  const ref = useRef(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handler = e => {
      const rect = ref.current.getBoundingClientRect();
      setMouse({
        x: e.clientX - rect.left - rect.width / 2,
        y: e.clientY - rect.top - rect.height / 2,
      });
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const updatePos = () => {
      const { x, y } = mouse;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = x * 0.15;
      const deltaY = y * 0.15;
      el.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
    };
    updatePos();
    const interval = setInterval(updatePos, 30);
    return () => clearInterval(interval);
  }, [mouse]);

  return (
    <button
      ref={ref}
      className={className}
      onClick={e => {
        e.stopPropagation();
        if (onClick) onClick(e);
      }}
    >
      {children}
    </button>
  );
};

export default MagneticButton;
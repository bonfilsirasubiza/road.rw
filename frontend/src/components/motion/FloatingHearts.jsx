import { useEffect, useState } from "react";

const FloatingHearts = () => {
  const [hearts, setHearts] = useState(
    Array.from({ length: 20 }, () => ({
      left: Math.random() * 100 + "%",
      top: Math.random() * 100 + "%",
      delay: Math.random() * 10 + "s",
      duration: 15 + Math.random() * 10 + "s",
    }))
  );

  useEffect(() => {
    const sheet = document.createElement("style");
    sheet.innerHTML = `
      @keyframes float {
        0%, 100% { transform: translateY(0) translateX(0); }
        50% { transform: translateY(-20px) translateX(10px); }
      }
      .heart { position: absolute; width: 10px; height: 10px; background: #e8236e; clip-path: polygon(50% 0%, 0% 100%, 100% 100%); animation: float var(--duration) var(--easing) infinite; }
    `;
    document.head.appendChild(sheet);

    return () => {
      document.head.removeChild(sheet);
    };
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
        transform: "perspective(1000px)",
      }}
    >
      {hearts.map((h, i) => (
        <div
          key={i}
          className="heart"
          style={{ left: h.left, top: h.top, "--duration": h.duration, "--easing": "cubic-bezier(0.16, 1, 0.3, 1)" }}
        />
      ))}
    </div>
  );
};

export default FloatingHearts;
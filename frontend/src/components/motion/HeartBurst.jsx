import { useRef, useEffect, useState } from "react";

const HeartBurst = ({ x, y, count = 12, color = "#e8236e" }) => {
  const containerRef = useRef(null);

  const [hearts, setHearts] = useState(
    Array.from({ length: count }, () => ({
      left: x,
      top: y,
      scale: 0,
      opacity: 1,
      rotate: Math.random() * 360,
    }))
  );

  useEffect(() => {
    const init = () => {
      const elems = [];
      for (let i = 0; i < count; i++) {
        const heart = document.createElement("div");
        heart.className = "burst-heart";
        heart.style.cssText = `
          position: absolute;
          left: ${hearts[i].left}px;
          top: ${hearts[i].top}px;
          width: 10px;
          height: 10px;
          background: ${color};
          clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
          transform: scale(${hearts[i].scale}) rotate(${hearts[i].rotate}deg);
          opacity: ${hearts[i].opacity};
       `;
        containerRef.current.appendChild(heart);
        elems.push(heart);
      }

      // trigger animation
      requestAnimationFrame(() => {
        elems.forEach((h, idx) => {
          setTimeout(() => {
            h.style.transition = "all 0.6s ease-out";
            h.style.transform = `scale(1.5) rotate(${idx * (360 / count)}deg) translateY(-50px)`;
            h.style.opacity = 0;
          }, idx * 30);
        });
      });

      setTimeout(() => {
        elems.forEach(h => h.remove());
        setHearts(
          Array.from({ length: count }, () => ({
            left: x,
            top: y,
            scale: 0,
            opacity: 1,
            rotate: Math.random() * 360,
          }))
        );
      }, 600);
    };

    init();

    return () => {
      // cleanup if component unmounts mid‑animation
      const existing = containerRef.current.querySelectorAll(".burst-heart");
      existing.forEach(el => el.remove());
    };
  }, [x, y, count, color]);

  return null;
};

export default HeartBurst;
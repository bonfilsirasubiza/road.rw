import { useState, useEffect } from "react";

const Skeleton = ({ type = "card", className, timeout = 1500 }) => {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), timeout);
    return () => clearTimeout(timer);
  }, []);

  const base = "rounded-portal-card bg-portal-surface shadow-portal-sm";

  if (!loaded) {
    if (type === "card") {
      return (
        <div
          className={`${base} ${className || ""} skeleton-card`}
          aria-busy={!loaded}
          aria-label="Loading"
        />
      );
    }
    if (type === "avatar") {
      return (
        <div
          className={`${base} avatar-skeleton`}
          aria-busy={!loaded}
          aria-label="Loading avatar"
        />
      );
    }
    return <div className={`${base} ${className || ""} skeleton`} aria-busy={!loaded} aria-label="Loading" />;
  }

  // when loaded, render nothing (or you could render the real child)
  return null;
};

export default Skeleton;
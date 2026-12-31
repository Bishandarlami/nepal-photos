'use client';

import { useEffect, useRef, useState } from 'react';

/** An image that fades in once it has loaded */
export function FadeImg({
  className = '',
  alt = '',
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [waiting, setWaiting] = useState(false);

  // images that are already there stay visible
  useEffect(() => {
    setWaiting(!ref.current?.complete);
  }, [props.src]);

  return (
    <img
      {...props}
      ref={ref}
      alt={alt}
      onLoad={() => setWaiting(false)}
      onError={() => setWaiting(false)}
      className={`transition duration-700 ${waiting ? 'opacity-0' : 'opacity-100'} ${className}`}
    />
  );
}

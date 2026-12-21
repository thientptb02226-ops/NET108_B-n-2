import { createElement, useEffect, useRef, useState } from 'react';

interface Props {
  src: string;
  name: string;
}

export function ProductModelViewer(props: Props) {
  return <Model key={props.src} {...props} />;
}

function Model({ src, name }: Props) {
  const element = useRef<HTMLElement | null>(null);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    void import('@google/model-viewer')
      .then(() => { if (active) setReady(true); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const viewer = element.current;
    if (!ready || !viewer) return;
    const onLoad = () => setLoaded(true);
    const onError = () => setError(true);
    viewer.addEventListener('load', onLoad);
    viewer.addEventListener('error', onError);
    return () => { viewer.removeEventListener('load', onLoad); viewer.removeEventListener('error', onError); };
  }, [ready]);

  if (error) return <p role="alert" className="max-w-xs text-center text-sm text-rose-800">Không mở được mô hình 3D. Hãy kiểm tra file GLB của sản phẩm.</p>;

  return <>
    {!loaded && <p role="status" className="absolute text-sm text-[#52665a]">Đang tải mô hình 3D…</p>}
    {ready && createElement('model-viewer', {
      ref: element,
      src,
      alt: `Mô hình 3D của ${name}`,
      'camera-controls': '',
      'auto-rotate': '',
      'touch-action': 'pan-y',
      'shadow-intensity': '1',
      style: { width: '100%', height: 'min(60vh, 520px)', minHeight: 320 },
    })}
  </>;
}

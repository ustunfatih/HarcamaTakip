import React, { useEffect, useRef, useState } from 'react';

export function GoogleLogin({clientId, done}: {clientId:string; done:()=>void}) {
  const ref = useRef<HTMLDivElement>(null);
  const [error,setError] = useState('');
  const success = useRef(done);
  success.current = done;
  useEffect(() => {
    let active = true;
    async function callback({credential}:{credential:string}) {
      if (!active) return;
      try {
        const result = await fetch('/api/auth/login', {
          method:'POST', headers:{'Content-Type':'application/json','X-Harcama-Login':'google'},
          body:JSON.stringify({credential})
        });
        if (result.ok && (await result.json()).success) success.current();
        else setError('Giriş doğrulanamadı. İzin verilen aile hesabını seçin.');
      } catch { setError('Bağlantıyı kontrol edip yeniden deneyin.'); }
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => {
      if (!active || !ref.current) return;
      const id = (window as any).google.accounts.id;
      id.initialize({client_id:clientId,callback});
      id.renderButton(ref.current,{size:'large',shape:'pill',locale:'tr',width:260});
    };
    script.onerror = () => setError('Google yüklenemedi. Sayfayı yenileyin.');
    document.head.appendChild(script);
    return () => {active=false; script.remove();};
  },[clientId]);
  return <main style={{minHeight:'100dvh',display:'grid',placeItems:'center',background:'#111712',color:'#fafbf4',textAlign:'center'}}>
    <section style={{padding:24}}>
      <div style={{fontWeight:900,fontSize:54,color:'#c8fa50'}}>₺</div>
      <h1 style={{fontSize:36,fontWeight:800,letterSpacing:'-2px'}}>HarcamaTakip</h1>
      <p style={{margin:'8px 0 30px',color:'#bbc3b7'}}>Aile hesabınızla devam edin.</p>
      <div ref={ref} style={{display:'grid',justifyContent:'center'}}/>
      {error && <p role="alert">{error}</p>}
    </section>
  </main>;
}

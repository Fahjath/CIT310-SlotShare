import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import i18next from 'i18next';
import { initReactI18next,useTranslation } from 'react-i18next';
import { LIVE_PATH,isHealth,isLocale,type Locale } from '@slotshare/contracts';
import { resources } from '@slotshare/i18n';
import './styles.css';

function preferredLanguage():Locale {
  try { const v=localStorage.getItem('slotshare.guestLocale'); return isLocale(v)?v:'en'; } catch { return 'en'; }
}
void i18next.use(initReactI18next).init({ resources,lng:preferredLanguage(),fallbackLng:'en',interpolation:{escapeValue:false} });

type Connection='checking'|'online'|'offline';
function App() {
  const {t,i18n}=useTranslation();
  const [status,setStatus]=useState<Connection>('checking');
  const check=useCallback(async(signal?:AbortSignal)=>{
    setStatus('checking');
    try {
      const response=await fetch(LIVE_PATH,{cache:'no-store',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(5000)]):AbortSignal.timeout(5000),headers:{Accept:'application/json'}});
      const data:unknown=await response.json();
      if (signal?.aborted) return;
      setStatus(response.ok&&isHealth(data)&&data.status==='OK'?'online':'offline');
    } catch { if(!signal?.aborted)setStatus('offline'); }
  },[]);
  useEffect(()=>{ const ac=new AbortController(); void check(ac.signal);return()=>ac.abort(); },[check]);
  useEffect(()=>{ document.documentElement.lang=i18n.language==='ta'?'ta':'en'; },[i18n.language]);
  async function changeLanguage(locale:Locale) { await i18n.changeLanguage(locale); try{localStorage.setItem('slotshare.guestLocale',locale)}catch{/* Preference is optional. */} }
  return <div className="app">
    <header className="header"><div className="header-inner">
      <div className="brand"><span className="brand-mark" aria-hidden="true"><span/></span><div><strong>{t('brand')}</strong><small>{t('brandSub')}</small></div></div>
      <div className="language" role="group" aria-label={t('language')}>
        <button type="button" aria-pressed={i18n.language==='en'} onClick={()=>void changeLanguage('en')}>{t('enLabel')}</button>
        <button type="button" aria-pressed={i18n.language==='ta'} onClick={()=>void changeLanguage('ta')}>{t('taLabel')}</button>
      </div>
    </div></header>
    <main className="content">
      <section className="intro"><p className="notice"><span className="dot" aria-hidden="true"/>{t('notice')}</p><h1>{t('heading')}</h1><p>{t('description')}</p></section>
      <div className="panels">
        <section className="panel"><h2>{t('availability')}</h2><p className={'status '+status} role="status" aria-live="polite"><span className="status-dot" aria-hidden="true"/>{t(status)}</p><p className="detail">{t('healthHelp')}</p><button className="primary" type="button" disabled={status==='checking'} onClick={()=>void check()}>{t('refresh')}</button></section>
        <section className="panel muted"><div className="calendar-icon" aria-hidden="true"><span/><span/><span/><span/></div><h2>{t('info')}</h2><p className="upcoming">{t('upcoming')}</p><p className="detail">{t('infoText')}</p></section>
      </div>
      <p className="privacy">{t('privacy')}</p>
    </main>
  </div>;
}
const root=document.getElementById('root');
if (!root) throw new Error('Missing root');
createRoot(root).render(<React.StrictMode><App/></React.StrictMode>);

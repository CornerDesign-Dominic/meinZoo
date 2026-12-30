// The SDK caches provider tokens in IndexedDB by Firebase app. Do not copy
// them to the save game, renew on a timer, or force a refresh on sign-in.
export function onDemandAppCheck(sdk,siteKey){
  const checks=new WeakMap();
  return auth=>{
    const app=auth.app;
    if(!checks.has(app)){
      checks.set(app,sdk.initializeAppCheck(app,{
        provider:new sdk.ReCaptchaEnterpriseProvider(siteKey),
        isTokenAutoRefreshEnabled:false
      }));
    }
    return checks.get(app);
  };
}

/* One-time cleanup of the old sign-in data (EvoHertz has no account), then open the tuner straight away. */
try{localStorage.removeItem('evohertz-auth-hint');localStorage.removeItem('evohertz-guest');Object.keys(localStorage).forEach(k=>{if(/^sb-.+-auth-token$/.test(k))localStorage.removeItem(k)})}catch(e){}
show('tune');

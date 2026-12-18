/** Parser-blocking head script: inspect only this visit, without parsing attribution. */
export const ROOT_ENTRY_SCRIPT = `(function(){
  var current = window.location;
  if (current.pathname === '/' && current.search.length > 0) {
    window.location.replace('/quiz' + current.search + current.hash);
  }
})();`;
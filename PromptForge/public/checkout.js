"use strict";
(() => {
  const status=document.querySelector("[role=status]");
  const token=document.querySelector("[name=pf-client]").content;
  const txn=new URLSearchParams(location.search).get("_ptxn");
  if(!window.Paddle||!token||!/^txn_[a-z0-9]+$/.test(txn||"")){
    status.textContent="Checkout is unavailable. Return to plans and try again.";return;
  }
  if(document.querySelector("[name=pf-mode]").content==="sandbox")Paddle.Environment.set("sandbox");
  const receipt="/pricing?payment=pending&transaction="+encodeURIComponent(txn);
  let completed=false;
  Paddle.Initialize({token,eventCallback:event=>{
    if(event.name==="checkout.completed"){completed=true;location.replace(receipt);}
    if(event.name==="checkout.closed"&&!completed)location.replace("/pricing?payment=closed");
    if(["checkout.error","checkout.payment.failed","checkout.payment.error"].includes(event.name))status.textContent="Payment could not be completed. Review your payment details in checkout.";
  }});
  Paddle.Checkout.open({transactionId:txn,settings:{displayMode:"overlay",theme:"dark",successUrl:location.origin+receipt}});
})();

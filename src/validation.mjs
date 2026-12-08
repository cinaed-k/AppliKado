export function validateForm(form){
 for(const el of form.querySelectorAll("input,textarea,select")){
  el.setCustomValidity("");
  const value=el.type==="password"?el.value:el.value.trim();
  if(el.required&&!value)el.setCustomValidity("Please enter a value, not just spaces.");
  else if(value&&el.minLength>0&&value.length<el.minLength)el.setCustomValidity(`Enter at least ${el.minLength} characters.`);
  else if(el.maxLength>0&&value.length>el.maxLength)el.setCustomValidity(`Enter no more than ${el.maxLength} characters.`);
 }
 return form.reportValidity();
}
export function authError(error){
 const message=error?.message||"The request failed. Please try again.";
 if(error?.code==="23505")return "You may have already submitted this record. Check your application history or reload before retrying.";
 if(error?.code==="42501")return "You do not have permission for this action. Check your account and try again.";
 if(/timed out|timeout|aborted/i.test(message))return "The request timed out. Check your connection and verify whether your changes were saved before retrying.";
 if(/signups not allowed|otp.*signup|user not found/i.test(message))return "No account was found for this email. Choose Create an account first, or check your email address.";
 if(/rate limit|too many requests|security purposes/i.test(message))return "Too many requests. Please wait before requesting another sign-in link.";
 if(/email.*(not authorized|not allowed|unauthorized)|not authorized.*email/i.test(message))return "Email delivery is restricted. Contact the site administrator to enable email delivery for your address.";
 if(/failed to fetch|network/i.test(message))return "Could not connect. Check your internet connection and try again.";
 return message;
}
import {parseRoute} from "./router.mjs";
export function safeNext(value,base){
 if(!value||typeof value!=="string")return "";
 const route=parseRoute(value,base);if(!route||["login","register","profile","forgot-password","reset-password","not-found"].includes(route.page))return "";
 // Preserve legacy bookmarks; the SPA understands both formats.
 const u=new URL(value,base);return u.pathname+u.search;
}

type Lifecycle={decision:'accepted'|'declined'|null;sent_at:string|null};
export function quoteStatus(v:Lifecycle,validUntil:string|null|undefined,today:string,older:boolean){
 if(v.decision)return v.decision;
 if(older)return 'superseded';
 if(validUntil&&validUntil<today)return 'expired';
 return v.sent_at?'sent':'draft';
}

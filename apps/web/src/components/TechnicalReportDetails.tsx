import {reportFields,type TechnicalReport} from '../lib/technical-visits';

export function TechnicalReportDetails({report}:{report:Record<keyof TechnicalReport,string|null>}){
 const entries=reportFields.filter(([key])=>report[key]);
 if(!entries.length)return null;
 return <dl className="technical-report-details">
  {entries.map(([key,label])=><div key={key}><dt><strong>{label}</strong></dt><dd>{report[key]}</dd></div>)}
 </dl>;
}

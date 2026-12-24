import "./cue.css";
export const order=["letter-p","letter-face","letter-r","letter-t","letter-f","letter-ring","letter-l","letter-i","letter-star"];
function Selection(){
  return <div className="cue-select">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/icon/logo-mark.svg" alt="" draggable={false}/>
    <i/><i/><i/><i/><b/>
    <svg className="cue-pointer" viewBox="0 0 28 32">
      <path d="M2 2 26 17 15 19 9 30Z" fill="#18181b" stroke="white" strokeWidth="2" strokeLinejoin="round"/>
    </svg>
  </div>
}
export function Cue() {
  return <div className="cue cue-f" aria-hidden="true"><Selection /></div>;
}

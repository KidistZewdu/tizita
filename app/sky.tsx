export default function Sky(){
  return <div className="sky" aria-hidden>
    <svg className="starlight" width="100%" height="43%" viewBox="0 0 1000 200" preserveAspectRatio="none">
      {Array.from({length:99},(_,i)=><circle key={i} cx={(i*472.2)%1000} cy={20+Math.sin(i*5)*12+(i*73)%149} r={.4+i%4*.26} fill="#fff6d6" opacity={.43+(i%7)*.08}/>)}
      <path className="constellation" d="m448 23 1.4 5.6L455 30l-5.6 1.4L448 37l-1.4-5.6L441 30l5.6-1.4zM838 52l1.1 4 4 1.1-4 1.1-1.1 4-1.1-4-4-1.1 4-1.1Z" fill="#fff8d8"/>
    </svg>
    <div className="glow"/>
    <svg className="skyline" viewBox="0 0 1600 380" preserveAspectRatio="none">
      <g className="clouds" fill="currentColor">
        <path d="M141 122l67-3 20-11 39-2 19-8 9-5 30-1 18 6 12 6 24 1 13 10 37 2 27 4z"/>
        <path d="M558 101l68-7 36 1 11-6 28-2 20-8 24 1 13 6 8 1 10 5 51 4 19 5z"/>
        <path d="M1104 76l52-3 46-9 17 1 27-16 27 1 20 12 22 1 15 6 53 3 32 6z"/>
        <path d="M904 136l35-4 25 1 24-8 22 4 33 5 18 3z"/>
      </g>
      <path className="far" d="M0 224L110 175 180 197 239 191 312 217 394 198 466 207 517 175 580 158 619 171 641 179 696 164 724 173 749 171 805 195 885 160 919 153 964 126 1002 137 1042 162 1080 166 1124 143 1142 147 1197 124 1256 159 1294 176 1333 163 1372 174 1452 152 1511 197 1545 188 1600 218V380H0Z"/>
      <path className="mid" d="M0 270L90 235 175 248 253 237 314 224 370 243 410 202 454 183 499 208 560 226 618 193 662 190 729 219 755 213 820 198 860 181 896 199 927 193 978 165 1037 160 1093 212 1186 181 1216 173 1260 195 1300 185 1354 168 1373 146 1420 130 1450 145 1465 159 1561 192 1600 174V380H0Z"/>
      <path className="near" d="M0 279L96 265 158 274 236 260 314 241 410 260 481 236 533 222 570 237 642 248 707 225 738 228 789 266 880 230 930 233 992 203 1077 242 1126 234 1162 219 1211 233 1279 211 1346 235 1450 197 1472 201 1543 190 1600 209V380H0Z"/>
      <g className="birds" stroke="currentColor" fill="none" strokeWidth="2.2" strokeLinecap="round">
        <path d="M695 129q7-1 12 6 3-10 15-10"/>
        <path d="M753 109q9 0 14 7 3-9 13-10"/>
        <path d="M727 152q7 0 10 4 3-6 9-6"/>
        <path d="M1285 107q6 0 12 6 2-7 10-8M1320 96q7-1 11 5 3-6 9-5"/>
      </g>
    </svg>
  </div>
}

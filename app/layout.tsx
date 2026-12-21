import type { Metadata } from 'next'
import './cinema.css'
import './attire.css'
import './market.css'
import './inside.css'
import './discover.css'

export const metadata:Metadata={
  title:'Tizita · ትዝታ',
  description:'An interactive 3D journey along the shore of Lake Tana in Bahir Dar.',
  icons:{icon:'/sun.svg'}
}

export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body>{children}</body></html>
}

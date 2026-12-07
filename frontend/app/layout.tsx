import "./globals.css";
import type {Metadata} from "next";
export const metadata:Metadata={title:"WoundTrack Edge AI",description:"Multimodal longitudinal wound monitoring prototype"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}

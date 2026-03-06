import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Coral Harbour | Fiduciary CRM',
  description: 'Coral Harbour Fiduciary Services — Client Intelligence Platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}

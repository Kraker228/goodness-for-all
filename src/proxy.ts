import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * De NLMTD-pagina staat op /NLMTD (hoofdletters). Redirects in next.config
 * matchen hoofdletterongevoelig en zouden dus eindeloos doorverwijzen; daarom
 * hier: elke andere schrijfwijze (/nlmtd, /Nlmtd, ...) gaat naar /NLMTD.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Zelfde aanpak voor /ANBI-gift (bv. /anbi-gift of /Anbi-Gift).
  if (pathname !== "/ANBI-gift" && pathname.toLowerCase().replace(/\/$/, "") === "/anbi-gift") {
    const url = request.nextUrl.clone();
    url.pathname = "/ANBI-gift";
    return NextResponse.redirect(url, 308);
  }
  if (pathname !== "/NLMTD" && pathname.toLowerCase().replace(/\/$/, "") === "/nlmtd") {
    const url = request.nextUrl.clone();
    url.pathname = "/NLMTD";
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}

export const config = {
  // Elke schrijfwijze van "nlmtd"; /NLMTD zelf gaat in de functie gewoon door.
  matcher: ["/:slug([nN][lL][mM][tT][dD])", "/:slug([aA][nN][bB][iI]-[gG][iI][fF][tT])"],
};

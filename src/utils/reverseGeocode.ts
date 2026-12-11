// Client helper for reverse geocoding coordinates via our server-side proxy
// Avoids browser CORS restrictions (CF1) and keeps REST API calls compliant.

export interface ReverseGeocodeResult {
  formattedAddress: string;
  placeId?: string;
  plusCode?: string;
  locality?: string;
  sublocality?: string;
  district?: string;
  state?: string;
  postalCode?: string;
  route?: string;
  isFallback?: boolean;
}

export async function reverseGeocodeCoords(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult | null> {
  try {
    const res = await fetch(
      `/api/maps/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
    );

    if (res.status === 429) {
      window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      return null;
    }

    const data = await res.json();

    if (data?.error?.status === "RESOURCE_EXHAUSTED" || data?.quotaExceeded) {
      window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      return null;
    }

    if (data?.success && data.formattedAddress) {
      return {
        formattedAddress: data.formattedAddress,
        placeId: data.placeId,
        plusCode: data.plusCode,
        locality: data.components?.locality,
        sublocality: data.components?.sublocality,
        district: data.components?.district,
        state: data.components?.state,
        postalCode: data.components?.postalCode,
        route: data.components?.route,
        isFallback: Boolean(data.isFallback),
      };
    }

    return null;
  } catch (err) {
    console.warn("Reverse geocode proxy failed:", err);
    return null;
  }
}

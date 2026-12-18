import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type Ubicacion = {
  latitud: number;
  longitud: number;
  barrio: string | null;
};

export type ResultadoUbicacion =
  | { ubicacion: Ubicacion }
  | { error: string };

export async function obtenerUbicacion(): Promise<ResultadoUbicacion> {
  const permiso = await Location.requestForegroundPermissionsAsync();
  if (permiso.status !== 'granted') {
    return { error: 'Sin permiso de ubicación. Actívalo en Ajustes.' };
  }

  try {
    const posicion = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const { latitude: latitud, longitude: longitud } = posicion.coords;
    const barrio = await barrioAproximado(latitud, longitud);
    return { ubicacion: { latitud, longitud, barrio } };
  } catch {
    return {
      error:
        'No se pudo leer el GPS. ¿Está activada la ubicación del teléfono?',
    };
  }
}

async function barrioAproximado(
  latitud: number,
  longitud: number
): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const [direccion] = await Location.reverseGeocodeAsync({
      latitude: latitud,
      longitude: longitud,
    });
    return (
      direccion?.district ??
      direccion?.subregion ??
      direccion?.city ??
      null
    );
  } catch {
    return null;
  }
}

export const formatoCoordenadas = (lat: number, lon: number): string =>
  `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type ResultadoFoto = { uri: string } | { error: string } | null;

const OPCIONES: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [4, 3],
  quality: 0.6,
};

export async function tomarFoto(): Promise<ResultadoFoto> {
  const permiso = await ImagePicker.requestCameraPermissionsAsync();
  if (!permiso.granted) {
    return {
      error: 'Sin permiso de cámara. Actívalo en Ajustes > Aplicaciones.',
    };
  }
  const resultado = await ImagePicker.launchCameraAsync(OPCIONES);
  if (resultado.canceled) return null;
  const uri = resultado.assets[0]?.uri;
  if (!uri) return { error: 'No se pudo obtener la foto capturada.' };
  return { uri };
}

export async function elegirDeGaleria(): Promise<ResultadoFoto> {
  const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permiso.granted) {
    return { error: 'Sin permiso para la galería.' };
  }
  const resultado = await ImagePicker.launchImageLibraryAsync(OPCIONES);
  if (resultado.canceled) return null;
  const uri = resultado.assets[0]?.uri;
  if (!uri) return { error: 'No se pudo obtener la imagen seleccionada.' };
  return { uri };
}

export function guardarFotoPermanente(uriTemporal: string): string {
  if (Platform.OS === 'web') return uriTemporal;
  const carpeta = new Directory(Paths.document, 'fotos');
  if (!carpeta.exists) carpeta.create();
  const destino = new File(carpeta, `reporte_${Date.now()}.jpg`);
  new File(uriTemporal).copy(destino);
  return destino.uri;
}

export function borrarFoto(uri: string | null): void {
  if (!uri || Platform.OS === 'web') return;
  try {
    const archivo = new File(uri);
    if (archivo.exists) archivo.delete();
  } catch {
    // Evita fallos si el archivo ya no existe
  }
}
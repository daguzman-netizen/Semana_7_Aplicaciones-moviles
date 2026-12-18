import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  elegirDeGaleria,
  tomarFoto,
  type ResultadoFoto,
} from '../app/nativo/camara';
import {
  formatoCoordenadas,
  obtenerUbicacion,
  type Ubicacion,
} from '../app/nativo/ubicacion';

type Props = {
  fotoUri: string | null;
  onFoto: (uri: string | null) => void;
  ubicacion: Ubicacion | null;
  onUbicacion: (u: Ubicacion | null) => void;
  onError: (mensaje: string) => void;
};

export function FotoYUbicacion({
  fotoUri,
  onFoto,
  ubicacion,
  onUbicacion,
  onError,
}: Props) {
  const [buscandoGps, setBuscandoGps] = useState(false);

  async function usarFoto(accion: () => Promise<ResultadoFoto>) {
    const r = await accion();
    if (r === null) return;
    if ('error' in r) return onError(r.error);
    onFoto(r.uri);
  }

  async function usarUbicacion() {
    setBuscandoGps(true);
    const r = await obtenerUbicacion();
    setBuscandoGps(false);
    if ('error' in r) return onError(r.error);
    onUbicacion(r.ubicacion);
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={styles.fila}>
        <Pressable style={styles.boton} onPress={() => usarFoto(tomarFoto)}>
          <Text style={styles.textoBoton}>📷 Cámara</Text>
        </Pressable>

        <Pressable
          style={styles.boton}
          onPress={() => usarFoto(elegirDeGaleria)}
        >
          <Text style={styles.textoBoton}>🖼️ Galería</Text>
        </Pressable>

        <Pressable
          style={styles.boton}
          onPress={usarUbicacion}
          disabled={buscandoGps}
        >
          {buscandoGps ? (
            <ActivityIndicator color="#236B45" />
          ) : (
            <Text style={styles.textoBoton}>📍 Ubicación</Text>
          )}
        </Pressable>
      </View>

      {fotoUri && (
        <View style={styles.vistaPrevia}>
          <Image
            source={{ uri: fotoUri }}
            style={styles.foto}
            accessibilityLabel="Foto del reporte"
          />
          <Pressable
            onPress={() => onFoto(null)}
            style={styles.quitar}
            accessibilityLabel="Quitar foto"
          >
            <Text style={styles.textoQuitar}>✕</Text>
          </Pressable>
        </View>
      )}

      {ubicacion && (
        <View style={styles.ubicacion}>
          <Text style={styles.textoUbicacion}>
            📍 {formatoCoordenadas(ubicacion.latitud, ubicacion.longitud)}
            {ubicacion.barrio ? ` · ${ubicacion.barrio}` : ''}
          </Text>
          <Pressable
            onPress={() => onUbicacion(null)}
            accessibilityLabel="Quitar ubicación"
          >
            <Text style={{ color: '#B91C1C', fontWeight: '700' }}>Quitar</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 8 },
  boton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#236B45',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F5EC',
  },
  textoBoton: { color: '#236B45', fontWeight: '600', fontSize: 13 },
  vistaPrevia: { position: 'relative', alignSelf: 'flex-start' },
  foto: {
    width: 160,
    height: 120,
    borderRadius: 10,
    backgroundColor: '#D5E2D7',
  },
  quitar: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoQuitar: { color: '#FFFFFF', fontWeight: '700' },
  ubicacion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E8F7EE',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  textoUbicacion: { color: '#263B2D', fontSize: 13, flex: 1 },
});
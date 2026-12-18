import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatoCoordenadas } from '../app/nativo/ubicacion';
import type { Reporte } from '../db/reportes';
import type { ReportePublico } from '../servicios/reportesNube';

type Props = { reportes: Reporte[]; comunidad: ReportePublico[] };

type Punto = {
  clave: string;
  titulo: string;
  latitud: number;
  longitud: number;
  icono: string;
  origen: string;
};

export function MapaReportes({ reportes, comunidad }: Props) {
  const puntos: Punto[] = [
    ...reportes.map((r) => ({
      clave: `mio-${r.id}`,
      titulo: r.titulo,
      latitud: r.latitud!,
      longitud: r.longitud!,
      icono: r.resuelto ? '🟢' : '🔴',
      origen: r.remoto_id != null ? 'Tuyo · ☁️ publicado' : 'Tuyo',
    })),
    ...comunidad.map((p) => ({
      clave: `nube-${p.id}`,
      titulo: p.titulo,
      latitud: p.latitud,
      longitud: p.longitud,
      icono: '🔵',
      origen: `Comunidad · ${p.barrio}`,
    })),
  ];

  const abrir = (p: Punto) =>
    Linking.openURL(
      `https://www.openstreetmap.org/?mlat=${p.latitud}&mlon=${p.longitud}#map=17/${p.latitud}/${p.longitud}`
    );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#F0F7F1' }} contentContainerStyle={{ padding: 16, gap: 10 }}>
      <View style={styles.aviso}>
        <Text style={styles.textoAviso}>
          🗺️ El mapa interactivo funciona en el celular. Aquí ves los puntos en OpenStreetMap.
        </Text>
      </View>
      {puntos.map((p) => (
        <Pressable key={p.clave} style={styles.fila} onPress={() => abrir(p)}>
          <Text style={{ fontSize: 20 }}>{p.icono}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.titulo}>{p.titulo}</Text>
            <Text style={styles.detalle}>
              {p.origen} · 📍 {formatoCoordenadas(p.latitud, p.longitud)}
            </Text>
          </View>
          <Text style={styles.enlace}>Abrir ↗</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  aviso: { backgroundColor: '#E0F7FB', borderRadius: 10, padding: 12 },
  textoAviso: { color: '#1E2F23', fontSize: 13 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#D5E2D7',
  },
  titulo: { fontWeight: '600', color: '#1E2F23' },
  detalle: { fontSize: 12, color: '#647568' },
  enlace: { color: '#236B45', fontWeight: '700' },
});
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import { verificarSesion } from '@/db/autenticacion';
import { CATEGORIAS, obtenerReportePorId, type Reporte } from '@/db/reportes';

export default function DetalleReporteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [autorizado, setAutorizado] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      async function cargarDetalleSeguro() {
        try {
          const sesionValida = await verificarSesion(db);

          if (!activo) return;

          if (!sesionValida) {
            setAutorizado(false);
            router.replace('/login');
            return;
          }

          setAutorizado(true);

          const idNumerico = Number(id);
          if (!Number.isNaN(idNumerico)) {
            const encontrado = await obtenerReportePorId(db, idNumerico);
            if (activo) {
              setReporte(encontrado);
            }
          }
        } catch (error) {
          console.error('Error verificando sesión en detalle:', error);
          if (activo) {
            setAutorizado(false);
            router.replace('/login');
          }
        }
      }

      cargarDetalleSeguro();

      return () => {
        activo = false;
      };
    }, [db, id, router])
  );

  if (!autorizado || !reporte) {
    return (
      <View style={styles.centrado}>
        <Text style={styles.textoSuave}>Cargando detalle del reporte...</Text>
      </View>
    );
  }

  const infoCategoria = CATEGORIAS.find((c) => c.valor === reporte.categoria);

  return (
    <View style={styles.contenedor}>
      <View style={styles.tarjeta}>
        <Text style={styles.icono}>{infoCategoria?.icono ?? '📌'}</Text>
        <Text style={styles.titulo}>{reporte.titulo}</Text>

        <View style={styles.filaDato}>
          <Text style={styles.etiqueta}>Categoría:</Text>
          <Text style={styles.valor}>{infoCategoria?.etiqueta ?? reporte.categoria}</Text>
        </View>

        <View style={styles.filaDato}>
          <Text style={styles.etiqueta}>Barrio:</Text>
          <Text style={styles.valor}>{reporte.barrio}</Text>
        </View>

        <View style={styles.filaDato}>
          <Text style={styles.etiqueta}>Estado:</Text>
          <Text
            style={[
              styles.valor,
              { color: reporte.resuelto ? Colores.exito : Colores.primario, fontWeight: '700' },
            ]}
          >
            {reporte.resuelto ? 'Resuelto ✓' : 'Pendiente'}
          </Text>
        </View>

        <View style={styles.filaDato}>
          <Text style={styles.etiqueta}>Fecha de creación:</Text>
          <Text style={styles.valor}>{new Date(reporte.creado_en).toLocaleString()}</Text>
        </View>
      </View>

      <Pressable style={styles.botonVolver} onPress={() => router.back()}>
        <Text style={styles.textoVolver}>← Volver a Reportes</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: Colores.fondo,
    padding: 16,
  },
  centrado: {
    flex: 1,
    backgroundColor: Colores.fondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
  },
  icono: {
    fontSize: 36,
    marginBottom: 8,
  },
  titulo: {
    fontSize: 20,
    fontWeight: '700',
    color: Colores.texto,
    marginBottom: 16,
  },
  filaDato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colores.borde,
  },
  etiqueta: {
    fontSize: 14,
    color: Colores.textoSuave,
    fontWeight: '600',
  },
  valor: {
    fontSize: 14,
    color: Colores.texto,
  },
  textoSuave: {
    color: Colores.textoSuave,
  },
  botonVolver: {
    backgroundColor: Colores.primario,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 18,
  },
  textoVolver: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import { CATEGORIAS, type Reporte } from '@/db/reportes';

type Props = {
  reporte: Reporte;
  onAlternarResuelto: (reporte: Reporte) => void;
  onEliminar: (id: number) => void;
  onVerDetalle: (id: number) => void;
};

export function ReporteItem({
  reporte,
  onAlternarResuelto,
  onEliminar,
  onVerDetalle,
}: Props) {
  const infoCategoria = CATEGORIAS.find((c) => c.valor === reporte.categoria);

  function confirmarEliminacion() {
    Alert.alert(
      'Eliminar reporte',
      `¿Seguro que deseas eliminar "${reporte.titulo}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => onEliminar(reporte.id) },
      ]
    );
  }

  return (
    <View style={[styles.tarjeta, reporte.resuelto && styles.tarjetaResuelta]}>
      <Pressable style={styles.contenido} onPress={() => onVerDetalle(reporte.id)}>
        <Text style={styles.icono}>{infoCategoria?.icono ?? '📌'}</Text>
        <View style={styles.textos}>
          <Text style={[styles.titulo, reporte.resuelto && styles.tituloTachado]}>
            {reporte.titulo}
          </Text>
          <Text style={styles.meta}>
            {infoCategoria?.etiqueta ?? reporte.categoria} · {reporte.barrio}
          </Text>
        </View>
      </Pressable>

      <View style={styles.acciones}>
        <Pressable
          style={[styles.boton, reporte.resuelto ? styles.botonHecho : styles.botonPendiente]}
          onPress={() => onAlternarResuelto(reporte)}
        >
          <Text style={styles.textoBoton}>✓</Text>
        </Pressable>

        <Pressable style={[styles.boton, styles.botonEliminar]} onPress={confirmarEliminacion}>
          <Text style={styles.textoBoton}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  tarjetaResuelta: {
    opacity: 0.7,
  },
  contenido: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  icono: {
    fontSize: 24,
  },
  textos: {
    flex: 1,
  },
  titulo: {
    fontSize: 15,
    fontWeight: '600',
    color: Colores.texto,
  },
  tituloTachado: {
    textDecorationLine: 'line-through',
    color: Colores.textoSuave,
  },
  meta: {
    fontSize: 12,
    color: Colores.textoSuave,
    marginTop: 2,
  },
  acciones: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8,
  },
  boton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonPendiente: {
    backgroundColor: Colores.primario,
  },
  botonHecho: {
    backgroundColor: Colores.exito,
  },
  botonEliminar: {
    backgroundColor: Colores.error,
  },
  textoBoton: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
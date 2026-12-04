import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ReporteItem } from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
import {
  cambiarEstado,
  CATEGORIAS,
  contarPendientes,
  crearReporte,
  eliminarReporte,
  listarReportes,
  listarReportesPorCategoria,
  validarReporte,
  type Categoria,
  type Reporte,
} from '@/db/reportes';
import { obtenerPerfil } from '@/storage/perfil';

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const router = useRouter();

  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [barrio, setBarrio] = useState('');
  const [mensajeError, setMensajeError] = useState<string | null>(null);

  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [totalGeneral, setTotalGeneral] = useState(0);
  const [pendientes, setPendientes] = useState(0);
  const [filtroCategoria, setFiltroCategoria] = useState<Categoria | 'todas'>('todas');

  const cargar = useCallback(
    async (catSeleccionada: Categoria | 'todas' = filtroCategoria) => {
      const [listaFiltrada, todos, numPendientes] = await Promise.all([
        listarReportesPorCategoria(db, catSeleccionada),
        listarReportes(db),
        contarPendientes(db),
      ]);
      setReportes(listaFiltrada);
      setTotalGeneral(todos.length);
      setPendientes(numPendientes);
    },
    [db, filtroCategoria]
  );

  useFocusEffect(
    useCallback(() => {
      async function sincronizarPantalla() {
        const perfil = await obtenerPerfil();
        if (perfil.barrio.trim().length > 0) {
          setBarrio(perfil.barrio);
        }
        await cargar(filtroCategoria);
      }
      sincronizarPantalla();
    }, [cargar, filtroCategoria])
  );

  async function guardar() {
    setMensajeError(null);
    const datos = {
      titulo,
      categoria: (categoria ?? '') as Categoria,
      barrio,
    };

    const error = validarReporte(datos);
    if (error) {
      setMensajeError(error);
      return;
    }

    await crearReporte(db, datos); // 1. guardar en el disco
    setTitulo('');
    setCategoria(null);
    await cargar(filtroCategoria); // 2. refrescar el estado
  }

  async function manejarAlternarResuelto(reporte: Reporte) {
    await cambiarEstado(db, reporte.id, !reporte.resuelto);
    await cargar(filtroCategoria);
  }

  async function manejarEliminar(id: number) {
    await eliminarReporte(db, id);
    await cargar(filtroCategoria);
  }

  async function cambiarFiltro(nuevaCategoria: Categoria | 'todas') {
    setFiltroCategoria(nuevaCategoria);
    await cargar(nuevaCategoria);
  }

  return (
    <View style={styles.contenedor}>
      <FlatList
        data={reportes}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.lista}
        ListHeaderComponent={
          <View>
            <View style={styles.tarjetaFormulario}>
              <Text style={styles.subtitulo}>Nuevo reporte ambiental</Text>

              <TextInput
                style={styles.input}
                placeholder="Título del problema (mín. 5 caracteres)"
                placeholderTextColor={Colores.textoSuave}
                value={titulo}
                onChangeText={setTitulo}
              />

              <TextInput
                style={styles.input}
                placeholder="Barrio (ej. San Sebastián)"
                placeholderTextColor={Colores.textoSuave}
                value={barrio}
                onChangeText={setBarrio}
              />

              <View style={styles.chipsFila}>
                {CATEGORIAS.map((cat) => {
                  const activa = categoria === cat.valor;
                  return (
                    <Pressable
                      key={cat.valor}
                      style={[styles.chip, activa && styles.chipActivo]}
                      onPress={() => setCategoria(cat.valor)}
                    >
                      <Text style={[styles.textoChip, activa && styles.textoChipActivo]}>
                        {cat.icono} {cat.etiqueta}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {mensajeError && <Text style={styles.error}>{mensajeError}</Text>}

              <Pressable style={styles.botonGuardar} onPress={guardar}>
                <Text style={styles.textoBotonGuardar}>Guardar reporte</Text>
              </Pressable>
            </View>

            <View style={styles.resumenFila}>
              <Text style={styles.resumenTexto}>
                {totalGeneral} {totalGeneral === 1 ? 'reporte' : 'reportes'} · {pendientes}{' '}
                {pendientes === 1 ? 'pendiente' : 'pendientes'}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtrosScroll}
            >
              <Pressable
                style={[styles.chipFiltro, filtroCategoria === 'todas' && styles.chipFiltroActivo]}
                onPress={() => cambiarFiltro('todas')}
              >
                <Text
                  style={[
                    styles.textoChip,
                    filtroCategoria === 'todas' && styles.textoChipActivo,
                  ]}
                >
                  Todas
                </Text>
              </Pressable>

              {CATEGORIAS.map((cat) => {
                const activo = filtroCategoria === cat.valor;
                return (
                  <Pressable
                    key={`filtro-${cat.valor}`}
                    style={[styles.chipFiltro, activo && styles.chipFiltroActivo]}
                    onPress={() => cambiarFiltro(cat.valor)}
                  >
                    <Text style={[styles.textoChip, activo && styles.textoChipActivo]}>
                      {cat.icono} {cat.etiqueta}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.vacio}>No hay reportes registrados para mostrar.</Text>
        }
        renderItem={({ item }) => (
          <ReporteItem
            reporte={item}
            onAlternarResuelto={manejarAlternarResuelto}
            onEliminar={manejarEliminar}
            onVerDetalle={(id) => router.push(`/reporte/${id}`)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: Colores.fondo,
  },
  lista: {
    padding: 16,
  },
  tarjetaFormulario: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  subtitulo: {
    fontSize: 16,
    fontWeight: '700',
    color: Colores.primario,
    marginBottom: 10,
  },
  input: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: Colores.texto,
    marginBottom: 10,
  },
  chipsFila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    borderWidth: 1,
    borderColor: Colores.borde,
    backgroundColor: Colores.fondo,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActivo: {
    backgroundColor: Colores.primario,
    borderColor: Colores.primario,
  },
  textoChip: {
    fontSize: 13,
    color: Colores.texto,
  },
  textoChipActivo: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  error: {
    color: Colores.error,
    fontWeight: '600',
    marginBottom: 8,
  },
  botonGuardar: {
    backgroundColor: Colores.primario,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  textoBotonGuardar: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  resumenFila: {
    marginBottom: 8,
  },
  resumenTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: Colores.texto,
  },
  filtrosScroll: {
    gap: 8,
    paddingBottom: 12,
  },
  chipFiltro: {
    borderWidth: 1,
    borderColor: Colores.borde,
    backgroundColor: Colores.tarjeta,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipFiltroActivo: {
    backgroundColor: Colores.primario,
    borderColor: Colores.primario,
  },
  vacio: {
    textAlign: 'center',
    color: Colores.textoSuave,
    marginTop: 24,
    fontSize: 14,
  },
});
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { FotoYUbicacion } from '../components/FotoYUbicacion';
import { ReporteItem } from '../components/ReporteItem';
import { cerrarSesion, verificarSesion } from '../db/autenticacion';
import {
  cambiarEstado,
  CATEGORIAS,
  contarPendientes,
  crearReporte,
  eliminarReporte,
  listarReportes,
  marcarPublicado,
  validarReporte,
  type CategoriaNube,
  type Reporte,
} from '../db/reportes';
import { mensajeDeError, publicarReporte } from '../servicios/reportesNube';
import { borrarFoto, guardarFotoPermanente } from './nativo/camara';
import { notificarReporteGuardado } from './nativo/notificaciones';
import type { Ubicacion } from './nativo/ubicacion';

export default function IndexScreen() {
  const db = useSQLiteContext();
  const router = useRouter();

  const [autorizado, setAutorizado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [publicandoId, setPublicandoId] = useState<number | null>(null);

  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<CategoriaNube>('basura');
  const [barrio, setBarrio] = useState('');
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; ok: boolean } | null>(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      setReportes(await listarReportes(db));
    } finally {
      setCargando(false);
    }
  }, [db]);

  useEffect(() => {
    let activo = true;
    (async () => {
      const valida = await verificarSesion(db);
      if (!activo) return;
      if (!valida) {
        router.replace('/login');
        return;
      }
      setAutorizado(true);
      await cargarDatos();
    })();
    return () => {
      activo = false;
    };
  }, [db, router, cargarDatos]);

  async function manejarGuardar() {
    if (guardando) return;
    setAviso(null);

    const datos = {
      titulo,
      categoria,
      barrio: barrio.trim() || ubicacion?.barrio || '',
      latitud: ubicacion?.latitud ?? null,
      longitud: ubicacion?.longitud ?? null,
    };

    const error = validarReporte(datos);
    if (error) {
      setAviso({ texto: error, ok: false });
      return;
    }

    try {
      setGuardando(true);
      const fotoGuardada = fotoUri ? guardarFotoPermanente(fotoUri) : null;
      await crearReporte(db, null, { ...datos, fotoUri: fotoGuardada });

      const tituloGuardado = titulo.trim();
      setTitulo('');
      setBarrio('');
      setFotoUri(null);
      setUbicacion(null);
      setAviso({ texto: 'Reporte guardado localmente.', ok: true });

      await cargarDatos();
      await notificarReporteGuardado(tituloGuardado, await contarPendientes(db));
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo guardar el reporte.';
      setAviso({ texto: msg, ok: false });
      Alert.alert('Error', msg);
    } finally {
      setGuardando(false);
    }
  }

  async function manejarPublicar(r: Reporte) {
    setPublicandoId(r.id);
    setAviso(null);
    try {
      const remotoId = await publicarReporte(r);
      await marcarPublicado(db, r.usuario_id, r.id, remotoId);
      setAviso({ texto: `☁️ "${r.titulo}" ya está en el mapa de la comunidad.`, ok: true });
      await cargarDatos();
    } catch (e) {
      setAviso({ texto: mensajeDeError(e), ok: false });
    } finally {
      setPublicandoId(null);
    }
  }

  async function manejarAlternarResuelto(r: Reporte) {
    await cambiarEstado(db, r.usuario_id, r.id, !r.resuelto);
    await cargarDatos();
  }

  async function manejarEliminar(r: Reporte) {
    borrarFoto(r.foto_uri);
    await eliminarReporte(db, r.usuario_id, r.id);
    await cargarDatos();
  }

  async function manejarCerrarSesion() {
    await cerrarSesion(db);
    router.replace('/login');
  }

  if (!autorizado) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator size="large" color="#236B45" />
      </View>
    );
  }

  const encabezado = (
    <View style={styles.cabecera}>
      <View style={styles.barraSuperior}>
        <View>
          <Text style={styles.tituloApp}>EcoReporte Cuenca</Text>
          <Text style={styles.subtituloApp}>Comunidad y nube · v0.4</Text>
        </View>
        <View style={styles.accionesSuperior}>
          <Pressable style={styles.botonMapa} onPress={() => router.push('/mapa' as never)}>
            <Text style={styles.textoMapa}>🗺️ Mapa</Text>
          </Pressable>
          <Pressable style={styles.botonSalir} onPress={manejarCerrarSesion}>
            <Text style={styles.textoSalir}>Salir</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.formulario}>
        <Text style={styles.tituloFormulario}>Nuevo reporte</Text>
        <TextInput
          style={styles.input}
          placeholder="Título (mín. 5 caracteres)"
          placeholderTextColor="#7A8B7E"
          value={titulo}
          onChangeText={setTitulo}
          editable={!guardando}
        />

        <View style={styles.categoriasFila}>
          {CATEGORIAS.map((item) => {
            const activa = item.valor === categoria;
            return (
              <Pressable
                key={item.valor}
                style={[styles.chip, activa && styles.chipActiva]}
                onPress={() => setCategoria(item.valor)}
                disabled={guardando}
              >
                <Text style={[styles.textoChip, activa && styles.textoChipActiva]}>
                  {item.icono} {item.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Barrio o sector"
          placeholderTextColor="#7A8B7E"
          value={barrio}
          onChangeText={setBarrio}
          editable={!guardando}
        />

        <FotoYUbicacion
          fotoUri={fotoUri}
          onFoto={setFotoUri}
          ubicacion={ubicacion}
          onUbicacion={(u) => {
            setUbicacion(u);
            if (u?.barrio && !barrio.trim()) setBarrio(u.barrio);
          }}
          onError={(msg) => setAviso({ texto: msg, ok: false })}
        />

        {aviso && (
          <Text style={[styles.aviso, { color: aviso.ok ? '#236B45' : '#B91C1C' }]}>
            {aviso.texto}
          </Text>
        )}

        <Pressable
          style={[styles.botonGuardar, guardando && styles.desactivado]}
          onPress={manejarGuardar}
          disabled={guardando}
        >
          {guardando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoGuardar}>Guardar reporte</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.tituloLista}>Reportes ({reportes.length})</Text>
    </View>
  );

  return (
    <FlatList
      style={styles.contenedor}
      contentContainerStyle={styles.contenidoLista}
      data={reportes}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={encabezado}
      renderItem={({ item }) => (
        <ReporteItem
          reporte={item}
          onAlternarResuelto={manejarAlternarResuelto}
          onEliminar={manejarEliminar}
          onPublicar={manejarPublicar}
          publicando={publicandoId === item.id}
        />
      )}
      ListEmptyComponent={
        cargando ? (
          <ActivityIndicator size="small" color="#236B45" style={{ marginTop: 20 }} />
        ) : (
          <Text style={styles.vacio}>Aún no hay reportes registrados.</Text>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: '#F0F7F1' },
  contenidoLista: { padding: 16, paddingBottom: 36 },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F0F7F1' },
  cabecera: { marginBottom: 8 },
  barraSuperior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  accionesSuperior: { flexDirection: 'row', gap: 8 },
  tituloApp: { fontSize: 22, fontWeight: 'bold', color: '#236B45' },
  subtituloApp: { fontSize: 13, color: '#647568' },
  botonMapa: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#236B45',
  },
  textoMapa: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  botonSalir: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#B91C1C',
    backgroundColor: '#FFF5F5',
  },
  textoSalir: { color: '#B91C1C', fontWeight: '700', fontSize: 13 },
  formulario: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D5E2D7',
    gap: 10,
  },
  tituloFormulario: { fontSize: 17, fontWeight: '700', color: '#244D35' },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: '#D5E2D7',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#FAFCFA',
    color: '#263B2D',
  },
  categoriasFila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#B8CEBC',
    backgroundColor: '#F7FAF7',
  },
  chipActiva: { backgroundColor: '#287A4D', borderColor: '#287A4D' },
  textoChip: { fontSize: 12, fontWeight: '600', color: '#344B3A' },
  textoChipActiva: { color: '#FFFFFF' },
  aviso: { fontSize: 13, fontWeight: '600' },
  botonGuardar: {
    height: 48,
    borderRadius: 10,
    backgroundColor: '#287A4D',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  desactivado: { opacity: 0.6 },
  textoGuardar: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  tituloLista: { fontSize: 16, fontWeight: '700', color: '#244D35', marginTop: 18, marginBottom: 8 },
  vacio: { textAlign: 'center', color: '#647568', marginTop: 20, fontSize: 14 },
});
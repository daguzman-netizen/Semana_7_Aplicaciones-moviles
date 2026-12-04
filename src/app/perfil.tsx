import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colores } from '@/constants/colores';
import {
    borrarPerfil,
    guardarPerfil,
    obtenerPerfil,
    PERFIL_VACIO,
    validarPerfil,
    type Perfil,
} from '@/storage/perfil';

export default function PerfilScreen() {
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VACIO);
  const [guardado, setGuardado] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  useEffect(() => {
    async function cargar() {
      const datos = await obtenerPerfil();
      setPerfil(datos);
      if (datos.nombre.trim().length >= 3) {
        setGuardado(true);
      }
    }
    cargar();
  }, []);

  async function manejarGuardar() {
    setMensajeError(null);
    setMensajeExito(null);

    const error = validarPerfil(perfil);
    if (error) {
      setMensajeError(error);
      return;
    }

    const limpio: Perfil = {
      nombre: perfil.nombre.trim(),
      barrio: perfil.barrio.trim(),
      correo: perfil.correo.trim(),
    };

    await guardarPerfil(limpio);
    setPerfil(limpio);
    setGuardado(true);
    setMensajeExito(`Perfil guardado en el teléfono. ¡Hola, ${limpio.nombre}!`);
  }

  async function manejarBorrar() {
    await borrarPerfil();
    setPerfil(PERFIL_VACIO);
    setGuardado(false);
    setMensajeError(null);
    setMensajeExito(null);
  }

  return (
    <ScrollView style={styles.contenedor} contentContainerStyle={styles.contenido}>
      {guardado && perfil.nombre.trim().length > 0 && (
        <View style={styles.bannerSaludo}>
          <Text style={styles.textoSaludo}>👋 Bienvenido/a, {perfil.nombre}</Text>
        </View>
      )}

      <Text style={styles.etiqueta}>Nombre *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. Ana Pérez"
        placeholderTextColor={Colores.textoSuave}
        value={perfil.nombre}
        onChangeText={(nombre) => setPerfil({ ...perfil, nombre })}
      />

      <Text style={styles.etiqueta}>Barrio predeterminado</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. El Vergel"
        placeholderTextColor={Colores.textoSuave}
        value={perfil.barrio}
        onChangeText={(barrio) => setPerfil({ ...perfil, barrio })}
      />

      <Text style={styles.etiqueta}>Correo electrónico</Text>
      <TextInput
        style={styles.input}
        placeholder="ana@ejemplo.com"
        placeholderTextColor={Colores.textoSuave}
        keyboardType="email-address"
        autoCapitalize="none"
        value={perfil.correo}
        onChangeText={(correo) => setPerfil({ ...perfil, correo })}
      />

      {mensajeError && <Text style={styles.error}>{mensajeError}</Text>}
      {mensajeExito && <Text style={styles.exito}>{mensajeExito}</Text>}

      <Pressable style={styles.botonPrimario} onPress={manejarGuardar}>
        <Text style={styles.textoBotonPrimario}>Guardar perfil</Text>
      </Pressable>

      <Pressable style={styles.botonSecundario} onPress={manejarBorrar}>
        <Text style={styles.textoBotonSecundario}>Borrar perfil</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: Colores.fondo,
  },
  contenido: {
    padding: 16,
  },
  bannerSaludo: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.acento,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  textoSaludo: {
    color: Colores.primario,
    fontWeight: '700',
    fontSize: 16,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: Colores.texto,
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colores.texto,
  },
  error: {
    color: Colores.error,
    marginTop: 10,
    fontWeight: '600',
  },
  exito: {
    color: Colores.exito,
    marginTop: 10,
    fontWeight: '600',
  },
  botonPrimario: {
    backgroundColor: Colores.primario,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 18,
  },
  textoBotonPrimario: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  botonSecundario: {
    borderColor: Colores.error,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  textoBotonSecundario: {
    color: Colores.error,
    fontWeight: '600',
    fontSize: 15,
  },
});
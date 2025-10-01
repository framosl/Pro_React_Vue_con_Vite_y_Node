<template>
  <div class="container">
    <!-- Título -->
    <h1 class="title">🌟 Formulario </h1>

    <!-- Formulario -->
    <div class="form-card">
      <h2 class="subtitle">Datos de la Persona</h2>
      <form @submit.prevent="handleSubmit" class="form">
        <!-- DNI -->
        <div class="form-group">
          <label>DNI</label>
          <input v-model="form.dni" required placeholder="Ingrese su DNI" :disabled="editingId" />
          <p v-if="errors.dni" class="error">{{ errors.dni }}</p>
        </div>

        <!-- Nombres -->
        <div class="form-group">
          <label>Nombres</label>
          <input v-model="form.nombres" required placeholder="Ingrese nombres" />
          <p v-if="errors.nombres" class="error">{{ errors.nombres }}</p>
        </div>

        <!-- Apellidos -->
        <div class="form-group">
          <label>Apellidos</label>
          <input v-model="form.apellidos" required placeholder="Ingrese apellidos" />
          <p v-if="errors.apellidos" class="error">{{ errors.apellidos }}</p>
        </div>

        <!-- Fecha de Nacimiento -->
        <div class="form-group">
          <label>Fecha de Nacimiento</label>
          <input type="date" v-model="form.fechaNacimiento" required />
          <p v-if="errors.fechaNacimiento" class="error">{{ errors.fechaNacimiento }}</p>
        </div>

        <!-- Género -->
        <div class="form-group">
          <label>Género</label>
          <div class="radio-group">
            <label>
              <input type="radio" value="Masculino" v-model="form.genero" /> Masculino
            </label>
            <label>
              <input type="radio" value="Femenino" v-model="form.genero" /> Femenino
            </label>
          </div>
          <p v-if="errors.genero" class="error">{{ errors.genero }}</p>
        </div>

        <!-- Ciudad -->
        <div class="form-group">
          <label>Ciudad</label>
          <select v-model="form.ciudad" required>
            <option disabled value="">Seleccione ciudad</option>
            <option value="Quito">Quito</option>
            <option value="Guayaquil">Guayaquil</option>
            <option value="Cuenca">Cuenca</option>
            <option value="Loja">Loja</option>
          </select>
          <p v-if="errors.ciudad" class="error">{{ errors.ciudad }}</p>
        </div>

        <!-- Botones -->
        <div class="button-group">
          <button type="submit">{{ editingId ? "Actualizar Registro" : "Guardar Nuevo" }}</button>
          <button v-if="editingId" type="button" @click="cancelEdit">Cancelar</button>
          <button type="button" @click="resetForm">🧹 Limpiar</button>
        </div>
      </form>
    </div>

    <!-- Tabla -->
    <div class="table-card">
      <h2>📋 Registros ({{ users.length }})</h2>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>DNI</th>
              <th>Nombres</th>
              <th>F. Nacimiento</th>
              <th>Género</th>
              <th>Ciudad</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="users.length === 0">
              <td colspan="7">No hay registros aún.</td>
            </tr>
            <tr v-for="u in users" :key="u.id">
              <td>{{ u.id }}</td>
              <td>{{ u.dni }}</td>
              <td>{{ u.nombres }} {{ u.apellidos }}</td>
              <td>{{ u.fechaNacimiento }}</td>
              <td>{{ u.genero }}</td>
              <td>{{ u.ciudad }}</td>
              <td>
                <button @click="startEdit(u)">✏️ Editar</button>
                <button @click="handleDelete(u.id)">🗑 Eliminar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mensajes -->
    <div v-if="successMessage" class="success">{{ successMessage }}</div>
  </div>
</template>

<script>
const API_URL = "http://localhost:3000/api/users";

export default {
  data() {
    return {
      form: {
        dni: "",
        nombres: "",
        apellidos: "",
        fechaNacimiento: "",
        genero: "",
        ciudad: "",
      },
      users: [],
      editingId: null,
      errors: {},
      successMessage: "",
    };
  },
  methods: {
    resetForm() {
      this.form = {
        dni: "",
        nombres: "",
        apellidos: "",
        fechaNacimiento: "",
        genero: "",
        ciudad: "",
      };
      this.editingId = null;
      this.errors = {};
      this.successMessage = "";
    },
    validateForm() {
      this.errors = {};
      const today = new Date().toISOString().split("T")[0];

      // DNI
      if (!/^\d{10}$/.test(this.form.dni)) {
        this.errors.dni = "El DNI debe tener 10 dígitos numéricos.";
      }

      // Nombres
      if (!/^[a-zA-ZÁÉÍÓÚÑáéíóúñ\s]+$/.test(this.form.nombres)) {
        this.errors.nombres = "Los nombres solo deben contener letras.";
      }

      // Apellidos
      if (!/^[a-zA-ZÁÉÍÓÚÑáéíóúñ\s]+$/.test(this.form.apellidos)) {
        this.errors.apellidos = "Los apellidos solo deben contener letras.";
      }

      // Fecha
      if (!this.form.fechaNacimiento) {
        this.errors.fechaNacimiento = "Debe ingresar una fecha de nacimiento.";
      } else if (this.form.fechaNacimiento > today) {
        this.errors.fechaNacimiento = "La fecha no puede ser futura.";
      }

      // Género
      if (!this.form.genero) {
        this.errors.genero = "Debe seleccionar un género.";
      }

      // Ciudad
      if (!this.form.ciudad) {
        this.errors.ciudad = "Debe seleccionar una ciudad.";
      }

      return Object.keys(this.errors).length === 0;
    },
    async getUsers() {
      try {
        const res = await fetch(API_URL);
        this.users = await res.json();
      } catch (error) {
        console.error("Error cargando usuarios:", error);
      }
    },
    startEdit(user) {
      const formattedDate = user.fechaNacimiento.split("T")[0] || user.fechaNacimiento;
      this.form = { ...user, fechaNacimiento: formattedDate };
      this.editingId = user.id;
      this.successMessage = "";
    },
    cancelEdit() {
      this.resetForm();
    },
    async handleDelete(id) {
      if (!window.confirm("¿Está seguro de eliminar este registro?")) return;
      try {
        await fetch(`${API_URL}/${id}`, { method: "DELETE" });
        this.getUsers();
      } catch (error) {
        console.error("Error eliminando:", error);
      }
    },
    async handleSubmit() {
      if (!this.validateForm()) return;

      const method = this.editingId ? "PUT" : "POST";
      const url = this.editingId ? `${API_URL}/${this.editingId}` : API_URL;

      try {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(this.form),
        });

        const data = await res.json();
        if (res.ok) {
          this.successMessage = this.editingId
            ? "Registro actualizado correctamente ✅"
            : "Registro guardado correctamente ✅";
          this.resetForm();
          this.getUsers();
        } else {
          console.error("Error en API:", data);
        }
      } catch (error) {
        console.error("Error de conexión:", error);
      }
    },
  },
  mounted() {
    this.getUsers();
  },
};
</script>

<style src="./style.css"></style>


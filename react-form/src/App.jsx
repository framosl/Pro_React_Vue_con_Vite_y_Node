import { useState, useEffect } from "react";
import './App.css';

const API_URL = "http://localhost:3000/api/users";

function App() {
  const [form, setForm] = useState({
    dni: "",
    nombres: "",
    apellidos: "",
    fechaNacimiento: "",
    genero: "",
    ciudad: "",
  });
  const [users, setUsers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [validationErrors, setValidationErrors] = useState([]);

  // Resetear formulario
  const resetForm = () => {
    setForm({ dni: "", nombres: "", apellidos: "", fechaNacimiento: "", genero: "", ciudad: "" });
    setEditingId(null);
    setValidationErrors([]);
  };

 // Manejo de cambios de inputs
const handleChange = (e) => {
  const { name, value } = e.target;
  setValidationErrors([]);

  // Validaciones
  if (name === "dni") {
    // solo números y máximo 10 dígitos
    if (!/^\d*$/.test(value)) return;
    if (value.length > 10) return;
  }

  if (name === "nombres" || name === "apellidos") {
    if (!/^[a-zA-Z\s]*$/.test(value)) return;
  }

  if (name === "fechaNacimiento") {
    const hoy = new Date().toISOString().split("T")[0];
    if (value > hoy) return; // no permitir fechas futuras
  }

  setForm({ ...form, [name]: value });
};

  // Obtener usuarios
  const getUsers = async () => {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      if(!res.ok) throw new Error(data.details || data.error || 'Fallo al obtener datos');
      setUsers(data);
    } catch (error) {
      console.error(error);
      setMessage(`❌ Error al cargar datos: ${error.message}`);
    }
  };

  // Eliminar usuario
  const handleDelete = async (id) => {
    if(!window.confirm("¿Está seguro de eliminar este registro?")) return;
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      const data = await res.json();
      setMessage(res.ok ? `✅ Registro con ID ${id} eliminado` : `❌ Error: ${data.error}`);
      getUsers();
    } catch (error) {
      console.error(error);
      setMessage("❌ Error de conexión al eliminar.");
    }
  };

  // Editar usuario
  const startEdit = (user) => {
    const formattedDate = user.fechaNacimiento.split('T')[0] || user.fechaNacimiento;
    setForm({ ...user, fechaNacimiento: formattedDate });
    setEditingId(user.id);
    setMessage(`✏️ Modo Edición: Editando DNI ${user.dni}`);
  };

  // Guardar o actualizar usuario
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("⏳ Procesando...");
    const method = editingId ? "PUT" : "POST";
    const url = editingId ? `${API_URL}/${editingId}` : API_URL;
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if(res.status === 400 && data.errors){
        setValidationErrors(data.errors);
        setMessage("⚠️ Error de validación, revise los campos.");
      } else if(res.ok){
        setMessage(`✅ ${data.message || "Operación exitosa."}`);
        resetForm();
        getUsers();
      } else {
        setMessage(`❌ Error: ${data.error || data.message}`);
      }
    } catch(error){
      console.error(error);
      setMessage("❌ Error de conexión al servidor.");
    }
  };

  useEffect(() => { getUsers(); }, []);

  return (
    <div className="app-container">

      {/* Mensaje de API */}
      {message && (
        <div className={`alert ${message.startsWith('❌') ? 'alert-error' : message.startsWith('⚠️') ? 'alert-warning' : 'alert-success'}`}>
          {message}
        </div>
      )}

      {/* Errores de validación */}
      {validationErrors.length > 0 && (
        <div className="alert alert-warning">
          <h3>⚠️ Campos por corregir:</h3>
          <ul>
            {validationErrors.map((e,i) => <li key={i}>{e.msg}</li>)}
          </ul>
        </div>
      )}

      {/* FORMULARIO */}
      <div className="card">
        <h1>{editingId ? "Editar Registro" : "FORMULARIO"}</h1>
        <form onSubmit={handleSubmit}>

          <div className="form-row">
            <input name="dni" placeholder="DNI" value={form.dni} onChange={handleChange} required disabled={editingId} />
            <input name="nombres" placeholder="Nombres" value={form.nombres} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <input name="apellidos" placeholder="Apellidos" value={form.apellidos} onChange={handleChange} required />
            <input type="date" name="fechaNacimiento" value={form.fechaNacimiento} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <div className="radio-group">
              {["Masculino","Femenino"].map(g => (
                <label key={g}>
                  <input type="radio" name="genero" value={g} checked={form.genero===g} onChange={handleChange} required />
                  {g}
                </label>
              ))}
            </div>
            <select name="ciudad" value={form.ciudad} onChange={handleChange} required>
              <option value="" disabled>Seleccione ciudad</option>
              <option value="Quito">Quito</option>
              <option value="Guayaquil">Guayaquil</option>
              <option value="Cuenca">Cuenca</option>
              <option value="Loja">Loja</option>
            </select>
          </div>

          <div className="form-row buttons">
            <button type="submit">{editingId ? "Actualizar Registro" : "Guardar Nuevo"}</button>
            {editingId &&
              <button type="button" onClick={() => {resetForm(); setMessage('Modo de creación restaurado.');}}>Cancelar Edición</button>
            }
          </div>

        </form>
      </div>

      {/* TABLA */}
      <div className="card table-container">
        <h2>Registros de Personas ({users.length})</h2>
        <table className="table-persons">
          <thead>
            <tr>
              {["ID","DNI","Nombres","F. Nacimiento","Género","Ciudad","Acciones"].map(h => <th key={h}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {users.length===0 ? (
              <tr><td colSpan="7" className="empty">No hay registros aún.</td></tr>
            ) : users.map(u => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.dni}</td>
                <td>{u.nombres} {u.apellidos}</td>
                <td>{u.fechaNacimiento}</td>
                <td>{u.genero}</td>
                <td>{u.ciudad}</td>
                <td className="actions">
                  <button className="btn-edit" onClick={()=>startEdit(u)}>✏️</button>
                  <button className="btn-delete" onClick={()=>handleDelete(u.id)}>🗑️</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}

export default App;



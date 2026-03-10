const SUPABASE_URL = "https://mpbdwmczbsipthwfnmun.supabase.co";

const SUPABASE_KEY = "sb_publishable_OijEhspf9JgMsq7Jr26FIg_nNqFFC_-";
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let misionesLocales = [];
let soyAdmin = false;
let misionEditandoId = null;

async function inicializar() {
    if (localStorage.getItem('rpg_admin') === 'true') {
        soyAdmin = true;
        document.getElementById('admin-tools-trigger').style.display = 'flex';
        document.getElementById('logout-trigger').style.display = 'flex';
        document.getElementById('login-trigger').style.display = 'none';
    }
    actualizarPantalla();
}

function toggleAdminPanel() {
    const p = document.getElementById('admin-panel');
    p.style.display = (p.style.display === 'block') ? 'none' : 'block';
}

async function actualizarPantalla() {
    const { data: misiones } = await _supabase.from('misiones').select('*').order('id', { ascending: false });
    const { data: interesados } = await _supabase.from('interesados').select('*');
    misionesLocales = misiones || [];
    renderizarTablon(interesados || []);
}

function renderizarTablon(listaInscritos) {
    const tablon = document.getElementById('tablon');
    tablon.innerHTML = '';
    misionesLocales.forEach(m => {
        const div = document.createElement('div');
        div.className = `mision-thumb ${m.estado}`;
        const rot = Math.floor(Math.random() * 8) - 4;
        div.style.transform = `rotate(${rot}deg)`;
        const count = listaInscritos.filter(i => i.mision_id == m.id).length;

        div.innerHTML = `
            ${soyAdmin ? `<div class="btn-delete-tool" onclick="event.stopPropagation(); borrarMision(${m.id})">✖</div>` : ''}
            ${soyAdmin ? `<div class="btn-edit-tool" onclick="event.stopPropagation(); prepararEdicion(${m.id})">⚙️</div>` : ''}
            <span class="categoria-tag">${m.categoria || 'Misión'}</span>
            <h3>${m.titulo}</h3>
            ${m.imagen_url ? `<img src="${m.imagen_url}" class="mision-img-preview">` : ''}
            <div class="recompensa">Recompensa: ${m.recompensa}</div>
            <div class="sello sello-${m.dificultad || 1}">
                ${m.dificultad == 3 ? '⚜️' : m.dificultad == 2 ? '⚔️' : '📜'}
            </div>
            <div style="margin-top:auto; font-size:10px">Inscritos: ${count}</div>
        `;
        div.onclick = () => abrirMision(m, listaInscritos.filter(i => i.mision_id == m.id));
        tablon.appendChild(div);
    });
}

function abrirMision(m, inscritos) {
    const modal = document.getElementById('modal-container');
    const detalle = document.getElementById('detalle-mision');
    detalle.innerHTML = `
        <h2 style="font-family:MedievalSharp; border-bottom:1px solid #333">${m.titulo}</h2>
        ${m.imagen_url ? `<img src="${m.imagen_url}" class="img-detalle">` : ''}
        <p><strong>Tipo:</strong> ${m.categoria} | <strong>Dificultad:</strong> ${m.dificultad}/3</p>
        <p style="margin:20px 0">${m.descripcion}</p>
        <p><strong>Recompensa:</strong> ${m.recompensa}</p>
        <div style="background:rgba(0,0,0,0.05); padding:15px; margin:20px 0">
            <strong>Candidatos:</strong>
            <ul style="list-style:none; padding:0; margin-top:10px;">
                ${inscritos.map(i => `
                    <li class="${i.aceptado ? 'aceptado' : ''}" style="display:flex; justify-content:space-between; align-items:center; padding:5px; border-bottom:1px solid rgba(0,0,0,0.05)">
                        ${i.nombre}
                        ${soyAdmin ? `<div><button onclick="aceptarCandidato(${i.id}, ${m.id})">✔️</button><button onclick="borrarCandidato(${i.id}, ${m.id})">❌</button></div>` : ''}
                    </li>
                `).join('') || '<li>Nadie...</li>'}
            </ul>
        </div>
        ${m.estado === 'disponible' ? `
            <input type="text" id="nombre-pj" placeholder="Tu firma...">
            <button class="rpg-button" onclick="apuntarse(${m.id})">Postularse</button>
        ` : '<strong>MISIÓN COMPLETADA</strong>'}
    `;
    modal.style.display = 'flex';
}

async function crearMisionDB() {
    const t = document.getElementById('add-titulo').value;
    const d = document.getElementById('add-desc').value;
    const r = document.getElementById('add-recompensa').value;
    const img = document.getElementById('add-imagen').value;
    const dif = document.getElementById('add-dificultad').value;
    const cat = document.getElementById('add-categoria').value;

    const data = { titulo: t, descripcion: d, recompensa: r, imagen_url: img, dificultad: parseInt(dif), categoria: cat };

    if (misionEditandoId) {
        await _supabase.from('misiones').update(data).eq('id', misionEditandoId);
    } else {
        await _supabase.from('misiones').insert([data]);
    }
    location.reload();
}

function prepararEdicion(id) {
    const m = misionesLocales.find(mis => mis.id === id);
    misionEditandoId = id;
    document.getElementById('add-titulo').value = m.titulo;
    document.getElementById('add-desc').value = m.descripcion;
    document.getElementById('add-recompensa').value = m.recompensa;
    document.getElementById('add-imagen').value = m.imagen_url || '';
    document.getElementById('add-dificultad').value = m.dificultad || 1;
    document.getElementById('add-categoria').value = m.categoria || 'Combate';
    document.getElementById('admin-panel').style.display = 'block';
    window.scrollTo(0,0);
}

// ... (Resto de funciones: borrarMision, apuntarse, refrescarTodo, Auth igual que antes) ...
// Asegúrate de incluir las funciones que faltan del paso anterior para que no de error
async function borrarMision(id) {
    if (confirm("¿Borrar misión y limpiar candidatos?")) {
        await _supabase.from('interesados').delete().eq('mision_id', id);
        await _supabase.from('misiones').delete().eq('id', id);
        actualizarPantalla();
    }
}
async function borrarCandidato(idInscrito, idMision) {
    await _supabase.from('interesados').delete().eq('id', idInscrito);
    refrescarTodo(idMision);
}
async function aceptarCandidato(idInscrito, idMision) {
    await _supabase.from('interesados').update({ aceptado: true }).eq('id', idInscrito);
    refrescarTodo(idMision);
}
async function refrescarTodo(idMision) {
    const { data: misiones } = await _supabase.from('misiones').select('*').order('id', { ascending: false });
    const { data: interesados } = await _supabase.from('interesados').select('*');
    misionesLocales = misiones || [];
    renderizarTablon(interesados || []);
    const misionActual = misionesLocales.find(m => m.id === idMision);
    const inscritosActual = (interesados || []).filter(i => i.mision_id == idMision);
    if (misionActual) abrirMision(misionActual, inscritosActual);
}
async function apuntarse(id) {
    const nombre = document.getElementById('nombre-pj').value;
    if (!nombre) return;
    await _supabase.from('interesados').insert([{ mision_id: id, nombre, aceptado: false }]);
    refrescarTodo(id);
}
function cerrarMision() { document.getElementById('modal-container').style.display = 'none'; }
function mostrarModalAuth() { document.getElementById('modal-auth').style.display = 'flex'; }
function cerrarModalAuth() { document.getElementById('modal-auth').style.display = 'none'; }
function cerrarSesion() { localStorage.removeItem('rpg_admin'); location.reload(); }
async function authAccion(tipo) {
    const user = document.getElementById('auth-user').value.trim();
    const pass = document.getElementById('auth-pass').value.trim();
    if (tipo === 'signup') {
        await _supabase.from('usuarios_gremio').insert([{ username: user, password: pass, es_admin: false }]);
        alert("Cuenta creada.");
    } else {
        const { data } = await _supabase.from('usuarios_gremio').select('*').eq('username', user).eq('password', pass).single();
        if (data && data.es_admin) { localStorage.setItem('rpg_admin', 'true'); location.reload(); }
        else alert("Acceso denegado.");
    }
}
inicializar();
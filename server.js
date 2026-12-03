const crypto = require('node:crypto');
const express = require('express');
const { PrismaClient } = require('@prisma/client');
const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 8080);
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(express.static('public'));
function hashPassword(password) { const salt=crypto.randomBytes(16).toString('hex'); const hash=crypto.scryptSync(password,salt,64).toString('hex'); return `scrypt$${salt}$${hash}`; }
function publicUser(u) { return { id:u.id,nome:u.nome,email:u.email,username:u.username,avatar:u.avatar }; }
app.get('/api',(req,res)=>res.json({message:'API funcionando corretamente!'}));
app.get('/api/health',(req,res)=>res.json({status:'ok',service:'jogo-da-velha'}));
app.post('/api/v1/usuarios',async(req,res,next)=>{try{const {nome,email,senha,username,avatar=''}=req.body||{};const n=typeof nome==='string'?nome.trim():'';const e=typeof email==='string'?email.trim().toLowerCase():'';const u=typeof username==='string'?username.trim():'';if(n.length<2||n.length>80)return res.status(400).json({erro:'O nome deve ter entre 2 e 80 caracteres.'});if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))return res.status(400).json({erro:'Informe um e-mail válido.'});if(typeof senha!=='string'||senha.length<8||senha.length>128)return res.status(400).json({erro:'A senha deve ter entre 8 e 128 caracteres.'});if(u.length<3||u.length>30)return res.status(400).json({erro:'O nome de usuário deve ter entre 3 e 30 caracteres.'});if(typeof avatar!=='string'||avatar.length>500)return res.status(400).json({erro:'O avatar informado é inválido.'});const user=await prisma.usuario.create({data:{nome:n,email:e,senha:hashPassword(senha),username:u,avatar}});return res.status(201).json(publicUser(user));}catch(error){if(error?.code==='P2002')return res.status(409).json({erro:'Este e-mail já está cadastrado.'});return next(error);}});
app.use('/api',(req,res)=>res.status(404).json({erro:'Endpoint não encontrado.'}));
app.use((error,req,res,next)=>{if(error instanceof SyntaxError&&error.status===400&&error.body)return res.status(400).json({erro:'JSON inválido.'});console.error('Erro interno:',error);return res.status(500).json({erro:'Erro interno do servidor.'});});
const server=app.listen(PORT,()=>console.log(`Servidor rodando em http://localhost:${PORT}`));
function shutdown(signal){console.log(`Recebido ${signal}; encerrando servidor.`);server.close(async()=>{await prisma.$disconnect();process.exit(0);});}
process.once('SIGINT',()=>shutdown('SIGINT'));process.once('SIGTERM',()=>shutdown('SIGTERM'));

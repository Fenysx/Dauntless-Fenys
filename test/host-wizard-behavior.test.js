'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/host-wizard-ui.js'),'utf8');
function makeHarness(readiness,addresses){
 const elements=new Map();
 const elt=id=>{
  if(!elements.has(id)){
   const e={id,value:'',textContent:'',disabled:false,hidden:false,open:false,options:[],classList:{toggle(){}},events:{},addEventListener(name,fn){this.events[name]=fn;},replaceChildren(...children){this.options=children;},append(...children){this.options.push(...children);},scrollIntoView(){}};
   if(id==='google-network-mode')e.value='lan';
   elements.set(id,e);
  }
  return elements.get(id);
 };
 const document={getElementById:elt,createElement:()=>({value:''})};
 const launcher={hostReadiness:async()=>({ok:true,...readiness}),localAddresses:async()=>({addresses}),tailscaleStatus:async()=>({ok:true,connected:false,message:'Tailscale não conectado'})};
 const window={launcher};
 const context=vm.createContext({document,window,operating:false,action:async()=>{},setScreen:()=>{},playersRefresh:async()=>{},setInterval:()=>1});
 vm.runInContext(source,context,{filename:'host-wizard-ui.js'});
 return {elt,window};
}
const ready={servicesReady:true,managedServices:true,adminKeySelected:true,authorizationSelected:true,googleActive:false,networkMode:'lan',advertisedAddress:'',signedIn:true};
test('hospedagem libera ativacao quando ha autorizacao, administrador e IPv4 valido',async()=>{
 const {elt,window}=makeHarness(ready,['192.168.0.7','192.168.0.8']);
 await window.hostWizard.refresh();
 assert.equal(elt('google-network-address').value,'192.168.0.7:61000');
 assert.equal(elt('google-lan-ip-suggestions').options.length,2);
 assert.equal(elt('google-host-activate').disabled,false);
 assert.match(elt('host-authorization-state').textContent,/Autorização Supabase válida/);
});
test('nao ativa host sem autorizacao e mostra proxima acao',async()=>{
 const {elt,window}=makeHarness({...ready,authorizationSelected:false},['192.168.0.7']);
 await window.hostWizard.refresh();
 assert.equal(elt('google-host-activate').disabled,true);
 assert.match(elt('host-next-step').textContent,/Autorização não encontrada/);
 assert.equal(elt('host-authorization-tools').open,true);
});
test('nao ativa host com servicos externos mesmo com autorizacao valida',async()=>{
 const {elt,window}=makeHarness({...ready,managedServices:false},['192.168.0.7']);
 await window.hostWizard.refresh();
 assert.equal(elt('google-host-activate').disabled,true);
 assert.match(elt('host-next-step').textContent,/servidor já está ligado por outro programa/);
});
test('nao ativa Google sem IPv4 local disponivel',async()=>{
 const {elt,window}=makeHarness(ready,[]);
 await window.hostWizard.refresh();
 assert.equal(elt('google-host-activate').disabled,true);
 assert.match(elt('host-next-step').textContent,/Nenhum IPv4 local/);
});

test('o servidor basico pode ser iniciado sem Google, Supabase ou chave administrativa',async()=>{
 const state={...ready,servicesReady:false,managedServices:false,adminKeySelected:false,authorizationSelected:false,googleActive:false};
 const {elt,window}=makeHarness(state,['192.168.1.20']);
 await window.hostWizard.refresh();
 assert.equal(elt('host-start').disabled,false);
 assert.equal(elt('google-host-activate').disabled,true);
 assert.match(elt('host-overview').textContent,/Servidor desligado/);
});
test('o servidor basico ligado nao e tratado como erro quando Google ainda nao esta configurado',async()=>{
 const state={...ready,googleActive:false,adminKeySelected:false,authorizationSelected:false};
 const {elt,window}=makeHarness(state,['192.168.1.20']);
 await window.hostWizard.refresh();
 assert.equal(elt('host-start').disabled,true);
 assert.equal(elt('host-stop').disabled,false);
 assert.equal(elt('google-host-activate').disabled,true);
 assert.match(elt('host-overview').textContent,/Servidor ligado neste PC/);
 assert.doesNotMatch(elt('host-overview').textContent,/Google pendente|Supabase|autorizaç/i);
});

test('falha da consulta Tailscale preserva ativacao LAN e controles do servidor local',async()=>{
 const {elt,window}=makeHarness(ready,['192.168.0.7']);
 window.launcher.tailscaleStatus=async()=>{throw Error('VPN indisponível');};
 await window.hostWizard.refresh();
 assert.equal(elt('google-network-address').value,'192.168.0.7:61000');
 assert.equal(elt('google-host-activate').disabled,false);
 assert.equal(elt('host-stop').disabled,false);
 assert.match(elt('host-overview').textContent,/Servidor ligado neste PC/);
 assert.match(elt('tailscale-state').textContent,/Não foi possível verificar/);
});

test('perda do Tailscale limpa IP anterior e impede ativacao e convite privados',async()=>{
 const state={...ready,googleActive:true,networkMode:'tailscale',advertisedAddress:'100.64.1.20:61000'};
 const {elt,window}=makeHarness(state,['192.168.0.7']);
 elt('google-network-mode').value='tailscale';
 window.launcher.tailscaleStatus=async()=>({ok:true,connected:true,address:'100.64.1.20',message:'Conectado'});
 await window.hostWizard.refresh();
 assert.equal(elt('host-player-invite-generate').disabled,false);
 assert.equal(elt('tailscale-host-address').value,'100.64.1.20:61000');
 window.launcher.tailscaleStatus=async()=>{throw Error('Consulta interrompida');};
 await window.hostWizard.refresh();
 assert.equal(elt('tailscale-host-address').value,'');
 assert.equal(elt('google-network-address').value,'');
 assert.equal(elt('google-lan-ip-suggestions').options.length,0);
 assert.equal(elt('google-host-activate').disabled,true);
 assert.equal(elt('host-player-invite-generate').disabled,true);
 assert.equal(elt('host-stop').disabled,false);
});

test('falha da VPN nao impede ligar servidor local desligado',async()=>{
 const {elt,window}=makeHarness({...ready,servicesReady:false,managedServices:false},[]);
 window.launcher.tailscaleStatus=async()=>({ok:false,error:'VPN indisponível'});
 await window.hostWizard.refresh();
 assert.equal(elt('host-start').disabled,false);
 assert.equal(elt('google-host-activate').disabled,true);
 assert.match(elt('host-overview').textContent,/Servidor desligado/);
});

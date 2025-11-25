# 🎲 Gerador Automático de Dados

## Visão Geral

O botão **"🎲 Dados"** localizado no topo da aplicação permite gerar dados de exemplo automaticamente para testes e demonstrações do sistema.

---

## 📍 Localização

- **Posição**: Header da aplicação (canto superior)
- **Ao lado**: Badge de notificações e botão de tema
- **Cor**: Verde (🟢)
- **Visível**: Para todos os usuários logados

---

## 🎯 Funcionalidade

Ao clicar no botão, o sistema irá:

### 1️⃣ **Solicitar Confirmação**
```
Deseja gerar dados de exemplo automaticamente?

Isso criará:
- 5 veículos
- 5 usuários
- 10 checklists
- Logs de auditoria

⚠️ Os dados serão adicionados aos existentes.
```

### 2️⃣ **Gerar Dados**

#### 📦 **5 Veículos Variados**

| Veículo | Tipo | Placa | Status Revisão |
|---------|------|-------|----------------|
| Volvo FH 540 | Caminhão | ABC-1234 | ⚠️ Próxima |
| Ford Ka Sedan | Carro | XYZ-5678 | ⚠️ Próxima |
| VW Constellation | Caminhão | DEF-9012 | ✅ OK |
| Fiat Toro | Carro | GHI-3456 | ✅ OK |
| Mercedes Sprinter | Van | JKL-7890 | ❌ Vencida |

**Características:**
- Dados completos (marca, modelo, ano, KM, chassi, renavam)
- Revisões variadas (pendentes, OK, vencidas)
- Diferentes tipos (carro, caminhão, van)
- Datas realistas

---

#### 👥 **5 Usuários com Perfis Completos**

| Nome | Setor | Usuário | Veículo Vinculado |
|------|-------|---------|-------------------|
| João Silva | Operacional | joao.silva | Volvo FH 540 |
| Maria Santos | Logística | maria.santos | Ford Ka Sedan |
| Pedro Costa | Transporte | pedro.costa | VW Constellation |
| Ana Paula | Manutenção | ana.paula | Fiat Toro |
| Carlos Oliveira | Administrativo | carlos.oliveira | Mercedes Sprinter |

**Características:**
- Dados completos (CPF, telefone, CNH, datas)
- Senhas padrão: `123456`
- Permissões variadas
- Vinculados a veículos específicos
- Setores diferentes

---

#### 📋 **10 Checklists Realistas**

- **2 checklists por veículo**
- Datas variadas (últimos 20 dias)
- **Alguns com problemas**, outros sem
- KM progressivo por veículo
- Manutenções marcadas quando sem problemas

**Exemplos de Problemas Gerados:**
- Pneus (Traseiro Direito, Frente Esquerdo)
- Lâmpadas (Farol, Lanterna, Seta)
- Equipamentos (Sensor de Ré, Câmera, Rádio)

---

#### 📝 **Logs de Auditoria**

- Registro de criação de todos os veículos
- Registro de criação de todos os usuários
- Registro de criação de todos os checklists
- Registros com timestamps realistas

---

## 🔄 **O que Acontece Após a Geração**

1. **Toast de Confirmação**:
   ```
   ✅ Dados gerados com sucesso!
   5 veículos, 5 usuários e 10 checklists criados.
   ```

2. **Atualização Automática**:
   - Badge de notificações atualizado (3 revisões pendentes)
   - Página atual recarregada (se for veículos, usuários ou dashboard)
   - Dados imediatamente disponíveis

3. **Disponibilidade Imediata**:
   - Veículos aparecem na lista
   - Usuários podem fazer login
   - Checklists visíveis no histórico
   - Logs no histórico de auditoria

---

## ⚠️ **Observações Importantes**

### ✅ **Vantagens**
- Dados realistas e variados
- Útil para demonstrações
- Testes rápidos de funcionalidades
- Não sobrescreve dados existentes

### ⚠️ **Cuidados**
- **NÃO é destrutivo** - adiciona aos dados existentes
- Usuários com `username` duplicado serão ignorados
- IDs são gerados automaticamente pelo banco
- Pode ser executado múltiplas vezes

### 🚫 **Limitações**
- Não gera imagens (fotos dos veículos/usuários)
- CNH e fotos não são incluídas
- Imagens dos checklists não são geradas
- Histórico limitado a 20 dias

---

## 🎨 **Visual do Botão**

### **Modo Claro**
```css
Cor: Verde (#2ecc40)
Texto: Branco
Efeito Hover: Sobe e aumenta
Sombra: Verde suave
```

### **Modo Escuro**
```css
Cor: Verde mais escuro (#239a2f)
Texto: Branco
Efeito Hover: Mesmos efeitos
Border: Verde ainda mais escuro
```

---

## 🔐 **Credenciais dos Usuários Gerados**

| Usuário | Senha | Permissões |
|---------|-------|------------|
| joao.silva | 123456 | checklist |
| maria.santos | 123456 | checklist |
| pedro.costa | 123456 | checklist, vehicles |
| ana.paula | 123456 | checklist, vehicles |
| carlos.oliveira | 123456 | dashboard, vehicles, users, checklist, vizualizador |

**⚠️ Admin padrão permanece:**
- **Usuário**: admin
- **Senha**: 12345

---

## 📊 **Cenários de Teste Gerados**

### 1️⃣ **Veículo com Problema Pendente**
- **Volvo FH 540** - Checklist #1
- Problemas: Pneu e Farol
- Manutenção: Não feita
- Resultado: Aparece no dashboard com ícone ⚠️

### 2️⃣ **Veículo OK**
- **Volvo FH 540** - Checklist #2
- Sem problemas
- Resultado: Card normal

### 3️⃣ **Revisão Vencida**
- **Mercedes Sprinter**
- Data revisão: 15/10/2025 (vencida)
- Resultado: Badge com notificação vermelha

### 4️⃣ **Revisão Próxima**
- **Ford Ka Sedan**
- Data revisão: 20/11/2025 (5 dias)
- Resultado: Badge com notificação laranja

### 5️⃣ **Revisão OK**
- **VW Constellation**
- Revisão feita em 10/08/2025
- Próxima: 10/02/2026
- Resultado: Status OK ✅

---

## 🧪 **Como Usar para Testes**

### **Cenário 1: Teste de Busca**
```
1. Clique em "🎲 Dados"
2. Confirme a geração
3. Vá em "Veículos"
4. Busque por "Volvo" → Encontra Volvo FH 540
5. Busque por "ABC" → Encontra pela placa
```

### **Cenário 2: Teste de Filtros**
```
1. Gere os dados
2. Vá em "Veículos"
3. Filtre por "Caminhão" → 2 resultados
4. Filtre por "Com problemas" → Resultados com problemas
```

### **Cenário 3: Teste de Notificações**
```
1. Gere os dados
2. Badge mostra "3" notificações
3. Clique no badge → Vê 1 vencida, 2 próximas
```

### **Cenário 4: Teste de Relatórios PDF**
```
1. Gere os dados
2. Vá em "Histórico"
3. Clique "Exportar PDF" → Baixa relatório completo
```

### **Cenário 5: Teste de Login**
```
1. Gere os dados
2. Faça logout
3. Login com: joao.silva / 123456
4. Vê apenas o Volvo FH 540 (seu veículo)
```

---

## 🔄 **Limpeza de Dados**

Para limpar os dados gerados:

### **Opção 1: Manual (IndexedDB)**
```javascript
// No Console do navegador (F12):
indexedDB.deleteDatabase('fleet_mgmt_db_v1');
location.reload();
```

### **Opção 2: Limpeza Seletiva**
```
1. Vá em cada veículo gerado
2. Use "Editar" para modificar
3. Ou aguarde funcionalidade de exclusão
```

---

## 💡 **Dicas de Uso**

### ✅ **Quando Usar**
- Demonstrações para clientes
- Testes de novas funcionalidades
- Treinamento de usuários
- Apresentações do sistema
- Desenvolvimento/Debug

### ⚠️ **Quando NÃO Usar**
- Em ambiente de produção com dados reais
- Quando o banco já tem muitos dados
- Se não quiser dados de exemplo misturados

---

## 🎯 **Fluxo Completo de Demonstração**

```mermaid
1. Click "🎲 Dados"
   ↓
2. Confirma geração
   ↓
3. Sistema cria:
   - 5 veículos
   - 5 usuários  
   - 10 checklists
   - Logs
   ↓
4. Badge atualiza (3 notificações)
   ↓
5. Página recarrega
   ↓
6. Dados prontos para uso!
```

---

## 📞 **Suporte**

Problemas ou dúvidas sobre o gerador de dados?
- Verifique o console do navegador (F12)
- Revise os logs de auditoria no sistema
- Entre em contato com o administrador

---

**Desenvolvido para facilitar testes e demonstrações** 🚀
**Sistema de Gestão de Frota - Jaupavi**

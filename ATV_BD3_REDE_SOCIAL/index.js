const express = require ('express');
const ejs = require ('ejs');
const http = require ('http');
const path = require ('path');

const socketIO = require ('socket.io');

const mongoose = require ('mongoose');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.static(path.join(__dirname, 'public')));
app.set('views', path.join(__dirname, 'public'));
app.engine('html', ejs.renderFile);

app.use('/', (req, res)=>{
    res.render('index.html'); 
});

let messages = [];

let MessageSchema = new mongoose.Schema({
    usuario: String, 
    data_hora: String, 
    mensagem: String
});
let Message = mongoose.model('Message', MessageSchema); 

function conectDB(){
    // IMPORTANTE: Mantenha sua URL de conexão segura e fora do repositório público!
    let dbUrl = 'mongodb+srv://WeslleySamuel:cV13X23UUWeLGziE@cluster0.whxx5ug.mongodb.net/'

    mongoose.connect(dbUrl);

    mongoose.connection.on('error', console.error.bind(console, 'connection error: '));

    mongoose.connection.once('open', function callback(){
        console.log('Conectou!!!');
    
        // Busca as mensagens APÓS a conexão ser estabelecida
        Message.find({})
        .then(docs=> {
            console.log('Documentos encontrados na inicialização:');

            messages = docs;
        }).catch(error => {
            console.log ('Erro ao buscar mensagens na inicialização:' + error);
        });
    })
}

conectDB();

io.on ('connection', socket=>{
    console.log('ID de usuário conectado: ' + socket.id);

    // Envia todas as mensagens armazenadas (carregadas do DB)
    socket.emit('previousMessage', messages);


    socket.on('sendMessage', data=>{
        
        let msg = new Message(data);
        
        msg.save()
        .then(savedDoc => {

            messages.push(savedDoc);
            console.log(`Mensagem salva no DB com ID: ${savedDoc._id}`);
            
            io.emit('receivedMessage', savedDoc); 

        }).catch(error =>{
            console.error('Erro ao salvar no DB:', error);
        });
    });

    socket.on('deleteMessage', (messageId) => {
        console.log(`Tentativa de exclusão do post ID: ${messageId}`);

        Message.deleteOne({ _id: messageId })
            .then(result => {
                if (result.deletedCount > 0) {
                    console.log(`Post ID ${messageId} deletado com sucesso do DB.`);
                    
                    // 2. ATUALIZAR VARIÁVEL LOCAL (messages)
                    const index = messages.findIndex(msg => msg._id.toString() === messageId);
                    if (index !== -1) {
                        messages.splice(index, 1);
                    }

                    // 3. AVISAR TODOS OS CLIENTES
                    io.emit('messageDeleted', messageId);
                } else {
                    console.log(`Post ID ${messageId} não encontrado no DB.`);
                }
            })
            .catch(error => {
                console.error('Erro ao deletar post no DB:', error);
            });
    });
});
server.listen(3000, ()=>{
    console.log('SERVIDOR RODANDO EM - http://localhost:3000');
});
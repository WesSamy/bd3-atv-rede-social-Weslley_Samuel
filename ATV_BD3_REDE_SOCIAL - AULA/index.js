const express = require ('express');
const ejs = require ('ejs');
const http = require ('http');
const path = require ('path');

const socketIO = require ('socket.io');
const {Socket} = require ('dgram');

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

function conectDB(){
    let dbUrl = 'mongodb+srv://WeslleySamuel:cV13X23UUWeLGziE@cluster0.whxx5ug.mongodb.net/'

    mongoose.connect(dbUrl);

    mongoose.connection.on('error', console.error.bind(console, 'connection error: '));

    mongoose.connection.once('open', function callback(){console.log('Conectou!!!')})
    
    Message.find({})
        .then(docs=> {
            console.log('Documentos' + docs)
            messages = docs;
            console.log('Mensagens:' + messages);
        }).catch(error => {
            console.log ('Erro:' + error);
        });
}

let messages = [];

let Message = mongoose.model('Message', {usuario: String, data_hora: String, mensagem: String});

conectDB();

    io.on ('connection', socket=>{
        console.log('ID de usuário conectado: ' + socket.id);

        socket.emit('previousMessage', messages);

        socket.on('sendMessage', data=>{
            messages.push(data);

            let msg = new Message(data);
            //socket.broadcast.emit('receivedMessage', data);

            msg.save()
            .then(
                socket.broadcast.emit('receivedMessage', data)
            ).catch(error =>{
                console.log('Erro:' + error);
            });

        });
    });
    server.listen(3000, ()=>{
        console.log('SERVIDOR RODANDO EM - http://localhost:3000');
    });
const { String } = require('cs-tools')
const { Record, doesRecordExistByTag, getRecordFromTag, fuzzySearchByTag, deleteByTag } = require('dubnium-es5')
const { PORT = 80 } = process.env
const multer = require('multer')
const express = require('express')
const { existsSync, renameSync, rmSync, readFileSync } = require('fs')

const app = express()
module.exports.app = app

app.use(express.static('static'))
app.use(express.json([{limit: '1gb'}]))
app.set('trust proxy', true)

app.listen(PORT, () => {console.log(`Started! Port: ${PORT}`)})


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'pages')
    },
    filename: (req, file, cb) => {
 //       const { originalname } = file;
        cb(null, String(7) + '.html');
    }
})
const upload = multer({ storage }); 


app.post('/uploading',upload.single('file') , (req, res) => {
    try{
    if(doesRecordExistByTag(req.body.username)){
    if(getRecordFromTag(req.body.username).password != req.body.password){
        rmSync(__dirname+'/pages/'+req.file.filename)
        return res.sendFile(__dirname+'/wrongpass.html')
    }
    }

    require('./invalidchars.json').forEach(char => {
    if(req.body.username.toLowerCase().includes(char.toLowerCase())){
    rmSync(__dirname+'/pages/'+req.file.filename)
    res.send(`'${char}' is not allowed in usernames! <a href='javascript:history.back()'>Go back</a>`)
     return
    }
    })

    if(!doesRecordExistByTag(req.body.username)){
        new Record(req.body.username,{password:req.body.password})
    }

    renameSync(__dirname+'/pages/'+req.file.filename,__dirname+'/pages/'+encodeURIComponent(req.body.username)+'.html')
if(existsSync(__dirname+'/pages/'+req.body.username+'.html')){
    return res.sendFile(__dirname + '/pages/' + req.body.username+'.html')
}else{
if(doesRecordExistByTag(req.body.username)){
    return res.sendFile(__dirname+'/nopage.html')
}
return res.sendFile(__dirname+'/didnotupload.html')
}
    }catch{
        return res.sendFile(__dirname+'/didnotupload.html')
    }
});


app.get('/:id', (req,res) => {
let f = __dirname + '/pages/' + req.params.id + '.html'
if(existsSync(f)){
res.sendFile(f)
}else{
    if(doesRecordExistByTag(req.params.id)){
        return res.sendFile(__dirname+'/nopage.html')
    }
res.sendFile(__dirname + '/404.html')
}
})

app.get('/:id/source/json', (req,res) => {
    let f = __dirname + '/pages/' + req.params.id + '.html'
    if(existsSync(f)){
    res.send({
 source:readFileSync(__dirname + '/pages/' + req.params.id + '.html','utf-8').toString()
    })
    }else{
    res.send({code:404})
    }
    })


    

app.get('/s/:term',(req,res) => {

    res.sendFile(__dirname+'/search.html')

})
app.get('/s',(req,res) => {

    res.sendFile(__dirname+'/search.html')

})

app.get('/s/:term/json',(req,res) => {

    let unsendabledata = fuzzySearchByTag(req.params.term,2)

    let sendabledata = []

    unsendabledata.forEach(e => {
    sendabledata.push(e.tag)
    })
    
    
    res.send(sendabledata)

})

app.get('*', (req,res) => {
    res.sendFile(__dirname + '/404.html')
})

app.delete('/:id',(req,res) => {

    const { file_only, password } = req.headers
    if(getRecordFromTag(req.params.id).password != password) { return res.send({code:401}) }
    
    rmSync(__dirname+'/pages/'+req.params.id+'.html')
    if(file_only == false || file_only == 'false') deleteByTag(req.params.id)
    res.send({code:200})
    

})
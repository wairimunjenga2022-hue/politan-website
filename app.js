const express = require("express")
const bodyParser = require("body-parser")
const mysql = require("mysql")
require("dotenv").config()
const bcrypt = require("bcrypt")
const path = require("path")

const app = express()
app.use(bodyParser.json()); // for JSON data
app.use(bodyParser.urlencoded({ extended: true })); // for URL-encoded data
app.set('view engine', 'hbs')

const publicDir = path.join(__dirname, './public')
app.use(express.static(publicDir))
const port = process.env.PORT
const DB_HOST = process.env.DB_HOST
const DB_USER = process.env.DB_USER
const DB_PASSWORD = process.env.DB_PASSWORD
const DB_DATABASE = process.env.DB_DATABASE
const DB_PORT = process.env.DB_PORT

const db = mysql.createPool({
    connectionLimit: 100,
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_DATABASE,
    port: DB_PORT
})

db.getConnection((err, connection) => {
    if (err) throw (err)
})


app.get("/", (req, res) => {
    res.render("index")
})

app.get("/register", (req, res) => {
    res.render("register")
})

app.get("/login", (req, res) => {
    res.render("login")
})

app.get("/dataentry", (req, res) => {
        res.render("dataentry")
})

app.get("/about", (req, res) => {
    res.render("about")
})

app.get("/services", (req, res) => {
    res.render("services")
})

app.delete('/logout', (req, res) => {
    req.logOut()
    res.redirect('/login')
})

app.get("/membership", (req, res) => {
    db.query('SELECT * FROM members', (err, results) => {
        if (err) throw err;
        res.render('membership', { members: results });
    });
})

//REGISTER USER
app.post("/auth/register", async (req, res) => {
    const email = req.body.email;
    const username = req.body.name
    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    db.getConnection(async (err, connection) => {
        if (err) throw (err)
        const sqlSearch = "SELECT * FROM user WHERE email = ?"
        const search_query = mysql.format(sqlSearch, [email])
        const sqlInsert = "INSERT INTO user VALUES (0,?,?,?)"
        const insert_query = mysql.format(sqlInsert, [username, email, hashedPassword])
        await connection.query(search_query, async (err, result) => {
            if (err) throw (err)
            if (result.length != 0) {
                connection.release()
                return res.render('register', {
                    message: 'User already exists!'
                })
            }
            else {
                await connection.query(insert_query, (err, result) => {
                    connection.release()
                    if (err) throw (err)
                    return res.render('login', {
                        message: 'User Register succesful!'
                    })
                })
            }
        })
    })
})

//Enter data into database
app.post("/member/register", (req, res) => {
    const name = req.body.name
    const email = req.body.email
    const area = req.body.area
    const contribution = req.body.contribution
    db.getConnection(async (err, connection) => {
        if (err) throw (err)
        const sqlSearch = "SELECT * FROM members WHERE name = ?"
        const search_query = mysql.format(sqlSearch, [email])
        const sqlInsert = "INSERT INTO members VALUES (0,?,?,?,?)"
        const insert_query = mysql.format(sqlInsert, [name, email, area, contribution])
        await connection.query(search_query, async (err, result) => {
            if (err) throw (err)
            if (result.length != 0) {
                connection.release()
                return res.render('dataentry', {
                    message: 'Member already exists!'
                })
            }
            else {
                await connection.query(insert_query, (err, result) => {
                    connection.release()
                    if (err) throw (err)
                    return res.redirect('/membership')
                })
            }
        })
    })
})

//LOGIN (AUTHENTICATE USER)
app.post("/login", (req, res) => {
    const name = req.body.name
    const password = req.body.password
    db.getConnection(async (err, connection) => {
        if (err) throw (err)
        const sqlSearch = "Select * from user where username = ?"
        const search_query = mysql.format(sqlSearch, [name])
        await connection.query(search_query, async (err, result) => {
            connection.release()

            if (err) throw (err)
            if (result.length == 0) {
                return res.render('login', {
                    message: 'You entered the wrong details!'
                })
            }
            else {
                const hashedPassword = result[0].password
                //get the hashedPassword from result
                if (await bcrypt.compare(password, hashedPassword)) {
                    return res.redirect('/')
                }
                else {
                    return res.render('login', {
                        message: 'You entered the wrong details!'
                    })
                }
            }
        })
    })
})

app.listen(port, () => console.log(`Server Started on port ${port}...`))
from flask import Flask,render_template,redirect,request,url_for,session
from flask_sqlalchemy import SQLAlchemy
from flask_login import login_user,LoginManager,logout_user,login_required,UserMixin
from werkzeug.security import check_password_hash,generate_password_hash
from datetime import timedelta
from flask_mail import Mail,Message
from dotenv import load_dotenv
import os
load_dotenv()

app = Flask(__name__)

app.config['SQLALCHEMY_DATABASE_URI']= os.environ.get('DATABASE_URL')
app.config['SECRET_KEY']=os.environ.get('SECRET_KEY')
app.config['PERMANENT_SESSION_LIFETIME']= timedelta(hours=2)
app.config['MAIL_SERVER']='smtp.gmail.com'
app.config['MAIL_PORT']=587
app.config['MAIL_USE_TLS']=True
app.config['MAIL_USERNAME']=os.environ.get('MAIL_USERNAME')
app.config['MAIL_PASSWORD']=os.environ.get('MAIL_PASSWORD')
mail= Mail(app)

db = SQLAlchemy(app)

login_manager=LoginManager(app)
login_manager.login_view='login'

class Admin(UserMixin,db.Model):
    id  = db.Column(db.Integer,primary_key=True)
    username=db.Column(db.String(100),unique=True,nullable=False)
    password_hash =db.Column(db.String(100),nullable=False)



@login_manager.user_loader
def load_user(admin_id):
    return Admin.query.get(int(admin_id))

@app.route("/login",methods =['GET','POST'])
def login():
    if request.method=='POST':
        username = request.form['username']
        password= request.form['password']
        admin = Admin.query.filter_by(username=username).first()

        if admin and check_password_hash(admin.password_hash,password):
            session.permanent = True
            login_user(admin)
            return redirect(url_for('show_users'))
        else:
            return "Invalid Login"
    return render_template("login.html")

@app.route("/users")
@login_required
def show_users():
    search_query = request.args.get('q','').strip()

    if search_query:
        upcoming= User.query.filter_by(status="upcoming").filter(
            (User.username.ilike(f'%{search_query}'))| (User.email.ilike(f'%{search_query}'))
        ).all()
        completed = User.query.filter_by(status='completed').filter(
            (User.username.ilike(f'%{search_query}'))| (User.email.ilike(f'%{search_query}'))
        ).all()
    else:
        upcoming= User.query.filter_by(status='upcomming').all()
        completed =  User.query.filter_by(status='completed').all()
    
    return render_template("users.html",upcoming=upcoming,completed=completed)
    

@app.route("/logout")
@login_required
def logout():
    logout_user()
    return redirect(url_for("login"))

class User(db.Model):
    id= db.Column(db.Integer,primary_key=True)
    username=db.Column(db.String(100),nullable = False)
    email =db.Column(db.String(100),nullable=False)
    number=db.Column(db.Integer,nullable=False)
    package= db.Column(db.String(1000),nullable=False)
    note = db.Column(db.String(1000),nullable=True)
    travelers= db.Column(db.Integer,nullable=False)
    status=db.Column(db.String(20),nullable=False, default="upcomming")



@app.route("/")
def home():
    return render_template('index.html')

@app.route("/book",methods=['POST'])
def book_confirm():
    username = request.form['username']
    email = request.form['email']
    number = request.form['number']
    package = request.form['package']
    note = request.form['note']
    travelers= request.form['num_travelers']
    new_user = User(username= username,email=email,number=number,package=package,note=note,travelers=travelers)
    db.session.add(new_user)
    db.session.commit()

    msg=Message(
        subject=f'New Booking:{username}',
        sender='pratikbhattarai626@gmail.com',
        recipients=['pratikbhattarai626@gmail.com'],
        body=f"""New Booking request received:

        Name:{username}
        Email: {email}
        Phone: {number}
        Package: {package}
        Travelers: {travelers}
        Notes: {note}
        """
    )
    mail.send(msg)
    return "Done"

@app.route("/complete/<int:user_id>")
@login_required
def mark_complete(user_id):
    booking = User.query.get(user_id)
    booking.status="completed"
    db.session.commit()
    return redirect(url_for('show_users'))

@app.route("/delete/<int:user_id>")
@login_required
def delete_user(user_id):
    user_to_delete = User.query.get(user_id)
    db.session.delete(user_to_delete)
    db.session.commit()
    return redirect(url_for('show_users'))

@app.route("/bulk_delete",methods=['POST'])
@login_required
def bulk_delete():
    selected_ids=request.form.getlist('selected_ids')
    for user_id in selected_ids:
        user_to_delete = User.query.get(int(user_id))
        if user_to_delete:
            db.session.delete(user_to_delete)
    db.session.commit()
    return redirect(url_for('show_users'))

if __name__=="__main__":
    with app.app_context():
        hashed_pw=generate_password_hash("PPRA@098")
        # new_admin =Admin(username='pratik',password_hash=hashed_pw) # have to be commented after one run
        # db.session.add(new_admin) # have to be commented after one run
        db.create_all()
        # db.session.commit()# have to be commented after one run
        # ← manually create the context, since there's no real request happening
    app.run(debug=True)



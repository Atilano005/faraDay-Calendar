# faraDay [![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

calendario hecho en js con servidor python y memoria persistente, funciona enteramente sin internet.

##  Funcionamiento

  Calendario personal con posibilidad de añadir múltiples eventos en un día, señalización del día actual, visualización de actividades en el mes, semana, y día (últimos dos con especificidad de la hora) y con diferentes colores para diferenciar actividades. Datos son guardados enteramente en el disco, sin necesidad de una conexión a internet. Todo gracias a un servidor en Python el cuál lanza la página al ser activado y el cual se cierra automágicamente tras cerrar la ventana del navegador.

<img width="1366" height="658" alt="month view" src="https://github.com/user-attachments/assets/ea6e0422-468e-4ffa-ac62-578da031d585" />
<img width="1360" height="640" alt="day view" src="https://github.com/user-attachments/assets/fe988f4d-cdfb-42a3-aef4-bec46d91a928" />




## Uso e instalación

1. Descargar el archivo haciendo clic en "<> Code" y luego en "download ZIP" 
2. Asegurate de tener <a href="https://www.python.org/" target="_blank">Python</a> 3 instalado en el ordenador.
3. Tras descomprimir el zip en una carpeta, hacer click en "faraday_calendar.py" 
4. El calendario se abrirá en tu navegador predeterminado. Y tras realizar alguna acción como guardar un evento en la misma carpeta en donde se encuentre el programa se creara un archivo JSON el cual tendrá todos los datos.
5. Es recomendado cambiar el archivo "faraday_calendar.py" a uno con extension".pyw" para evitar la consola mientras se use el programa.

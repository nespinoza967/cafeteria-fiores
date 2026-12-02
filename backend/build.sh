#!/usr/bin/env bash
# Script de construcción para Render: se ejecuta en cada despliegue del back end.
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input
# Carga los datos de prueba solo la primera vez (si la base está vacía)
python manage.py cargar_datos_iniciales

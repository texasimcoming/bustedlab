"""The open cut of Archivo that sign.py writes the far numbers in, from the npm package @fontsource-variable/archivo. python sign_font.py <woff2> <out ttf>"""
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
f=instancer.instantiateVariableFont(TTFont(sys.argv[1]),{'wdth':78,'wght':780},overlap=instancer.OverlapMode.REMOVE); f.flavor=None; f.save(sys.argv[2])

import sys
import ezdxf
doc = ezdxf.readfile(sys.argv[1])
assert doc.units == 6
polys = list(doc.modelspace().query('LWPOLYLINE'))
assert len(polys) == 1, len(polys)
assert polys[0].closed and polys[0].dxf.layer == 'LOTE'
pts = list(polys[0].get_points('xy'))
area = abs(sum(x*v-y*u for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1])))/2
assert abs(area-400)<0.01, area
assert not doc.audit().errors
print('Normal read: 1 closed polyline, metre units, area',area)

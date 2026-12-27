/**
 * jsdom implements almost none of the SVG geometry APIs envelope.ts relies on
 * (SVGSVGElement.viewBox, SVGSVGElement.createSVGPoint, SVGPointList). Stub
 * just enough of them, on the specific svg/polyline instances Polyline
 * creates, for addPolyPoint/removePolyPoint to run through their real logic.
 */
export class FakeSvgPointList {
  private items: { x: number; y: number }[]
  constructor(initial: { x: number; y: number }[]) {
    this.items = initial
  }
  get numberOfItems() {
    return this.items.length
  }
  getItem(i: number) {
    return this.items[i]
  }
  insertItemBefore(item: { x: number; y: number }, index: number) {
    this.items.splice(index, 0, item)
    return item
  }
  removeItem(index: number) {
    return this.items.splice(index, 1)[0]
  }
  [Symbol.iterator]() {
    return this.items[Symbol.iterator]()
  }
}

/**
 * Like mockSvgGeometry, but on the prototypes, so it also covers an svg created
 * later: the viewBox and the points of a polyline are read from their
 * attributes. Returns a function that removes the stubs.
 */
export const installSvgGeometry = () => {
  const pointLists = new WeakMap<Element, FakeSvgPointList>()
  Object.defineProperty(SVGSVGElement.prototype, 'viewBox', {
    configurable: true,
    get(this: SVGSVGElement) {
      const [, , width, height] = (this.getAttribute('viewBox') || '0 0 0 0').split(' ').map(Number)
      return { baseVal: { width, height } }
    },
  })
  Object.defineProperty(SVGSVGElement.prototype, 'createSVGPoint', {
    configurable: true,
    value: () => ({ x: 0, y: 0 }),
  })
  Object.defineProperty(SVGElement.prototype, 'points', {
    configurable: true,
    get(this: SVGElement) {
      if (!pointLists.has(this)) {
        const pairs = (this.getAttribute('points') || '').split(' ').filter(Boolean)
        const items = pairs.map((pair) => {
          const [x, y] = pair.split(',').map(Number)
          return { x, y }
        })
        pointLists.set(this, new FakeSvgPointList(items))
      }
      return pointLists.get(this)
    },
  })
  return () => {
    delete (SVGSVGElement.prototype as any).viewBox
    delete (SVGSVGElement.prototype as any).createSVGPoint
    delete (SVGElement.prototype as any).points
  }
}

export const mockSvgGeometry = (svg: SVGSVGElement, width = 100, height = 100) => {
  Object.defineProperty(svg, 'viewBox', {
    configurable: true,
    value: { baseVal: { width, height } },
  })
  ;(svg as unknown as { createSVGPoint: () => { x: number; y: number } }).createSVGPoint = () => ({ x: 0, y: 0 })

  const polylineEl = svg.querySelector('polyline') as SVGPolylineElement
  Object.defineProperty(polylineEl, 'points', {
    configurable: true,
    value: new FakeSvgPointList([
      { x: 0, y: height },
      { x: width, y: height },
    ]),
  })
}

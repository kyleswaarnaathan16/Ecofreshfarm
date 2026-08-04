import { Link } from '@/lib/router';
import { Leaf, Sprout, ShoppingCart, BarChart3, Truck, ShieldCheck, ArrowRight } from 'lucide-react';

export function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary-800 via-primary-700 to-primary-600 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'url(https://images.pexels.com/photos/1656663/pexels-photo-1656663.jpeg?auto=compress&cs=tinysrgb&w=1200)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-2xl animate-slide-up">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 mb-6">
              <Sprout className="w-4 h-4" />
              <span className="text-sm font-medium">Smart Hydroponic Urban Farming</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Fresh Produce, Grown Indoors, Delivered to You
            </h1>
            <p className="text-lg text-primary-100 mb-8 leading-relaxed">
              EcoFresh Urban Farms uses advanced hydroponic technology to grow nutritious, pesticide-free produce in the heart of the city. Order online and get farm-fresh delivery to your door.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/shop" className="btn bg-white text-primary-700 hover:bg-primary-50 shadow-md">
                Shop Now <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/about" className="btn bg-white/10 backdrop-blur-sm text-white border border-white/20 hover:bg-white/20">
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl font-bold text-gray-900 mb-3">Why Choose EcoFresh?</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">We combine technology and nature to deliver the freshest, most sustainable produce in the UAE.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: <Leaf />, title: '100% Pesticide-Free', desc: 'Grown in controlled indoor environments without harmful chemicals.' },
              { icon: <Sprout />, title: 'Hydroponic Technology', desc: 'Advanced nutrient-rich water systems for faster, healthier growth.' },
              { icon: <Truck />, title: 'Farm to Door Delivery', desc: 'Harvested and delivered within hours for maximum freshness.' },
              { icon: <ShieldCheck />, title: 'Quality Guaranteed', desc: 'Every batch monitored with real-time environmental sensors.' },
            ].map((f, i) => (
              <div key={i} className="card p-6 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center mb-4">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-lg text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 lg:py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl font-bold text-gray-900 mb-3">How It Works</h2>
            <p className="text-gray-600">From our farm to your table in four simple steps.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { num: '01', title: 'Browse Products', desc: 'Explore our fresh hydroponic produce catalog.' },
              { num: '02', title: 'Add to Cart', desc: 'Select your favorite greens and herbs.' },
              { num: '03', title: 'Checkout', desc: 'Choose delivery and payment options.' },
              { num: '04', title: 'Track & Receive', desc: 'Track your order until it arrives fresh.' },
            ].map((step, i) => (
              <div key={i} className="relative">
                <div className="card p-6">
                  <span className="font-display text-3xl font-bold text-primary-200">{step.num}</span>
                  <h3 className="font-semibold text-lg text-gray-900 mt-2 mb-1">{step.title}</h3>
                  <p className="text-sm text-gray-600">{step.desc}</p>
                </div>
                {i < 3 && <ArrowRight className="hidden md:block absolute top-1/2 -right-3 w-6 h-6 text-primary-300 -translate-y-1/2" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-primary-700 to-primary-600 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ShoppingCart className="w-12 h-12 mx-auto mb-4 text-primary-200" />
          <h2 className="font-display text-3xl font-bold mb-3">Ready to Eat Fresh?</h2>
          <p className="text-primary-100 mb-6">Browse our selection of hydroponically grown produce and place your first order today.</p>
          <Link to="/shop" className="btn bg-white text-primary-700 hover:bg-primary-50 shadow-md inline-flex">
            Start Shopping <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

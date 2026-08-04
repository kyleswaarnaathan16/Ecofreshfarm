import { Leaf, Target, Eye, Sprout, Users, TrendingUp } from 'lucide-react';

export function AboutPage() {
  return (
    <div>
      <section className="bg-gradient-to-br from-primary-800 to-primary-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-bold mb-4">About EcoFresh Urban Farms</h1>
          <p className="text-primary-100 text-lg max-w-2xl">Pioneering sustainable agriculture in urban environments through innovative hydroponic technology.</p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-primary-600 font-semibold text-sm uppercase tracking-wide">Our Story</span>
            <h2 className="font-display text-3xl font-bold text-gray-900 mt-2 mb-4">Growing the Future of Food</h2>
            <p className="text-gray-600 mb-4">EcoFresh Urban Farms was founded with a simple mission: to bring fresh, nutritious, and sustainably grown produce to urban communities. We recognized the challenges of traditional agriculture—long supply chains, pesticide use, and water waste—and set out to create a better way.</p>
            <p className="text-gray-600 mb-4">Using state-of-the-art hydroponic systems, we grow a wide variety of leafy greens, herbs, and vegetables in controlled indoor environments. Our farms use 90% less water than traditional farming, eliminate the need for pesticides, and reduce food miles to a fraction of conventional produce.</p>
            <p className="text-gray-600">Today, EcoFresh operates multiple indoor farms across the UAE, serving thousands of customers with same-day delivery of freshly harvested produce.</p>
          </div>
          <div className="relative">
            <img src="https://images.pexels.com/photos/1656663/pexels-photo-1656663.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Hydroponic farm" className="rounded-xl shadow-lg w-full h-80 object-cover" />
            <div className="absolute -bottom-6 -left-6 bg-white rounded-xl shadow-lg p-4 hidden sm:block">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center">
                  <Sprout />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">90%</p>
                  <p className="text-sm text-gray-500">Less Water Usage</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: <Target />, title: 'Our Mission', desc: 'To transform urban food production through sustainable hydroponic technology, making fresh produce accessible to everyone.' },
              { icon: <Eye />, title: 'Our Vision', desc: 'A future where every city has its own indoor farms, reducing food miles and ensuring year-round access to nutritious produce.' },
              { icon: <Leaf />, title: 'Our Values', desc: 'Sustainability, innovation, quality, and community. We believe in doing right by people and the planet.' },
            ].map((item, i) => (
              <div key={i} className="card p-6">
                <div className="w-12 h-12 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center mb-4">{item.icon}</div>
                <h3 className="font-semibold text-lg text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl font-bold text-gray-900 mb-3">Our Impact</h2>
            <p className="text-gray-600">Real numbers that show our commitment to sustainable agriculture.</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: <Users />, value: '5,000+', label: 'Happy Customers' },
              { icon: <Leaf />, value: '9', label: 'Product Varieties' },
              { icon: <Sprout />, value: '4', label: 'Growing Zones' },
              { icon: <TrendingUp />, value: '90%', label: 'Less Water' },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="w-14 h-14 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center mx-auto mb-3">{stat.icon}</div>
                <p className="font-display text-3xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

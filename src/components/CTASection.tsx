import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";

export const CTASection = () => {
  return (
    <section className="py-40 relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute inset-0 bg-gradient-to-b from-card via-transparent to-transparent pointer-events-none" />
      
      <div className="container mx-auto px-6 text-center relative z-10">
        <motion.span
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-muted-foreground text-sm uppercase tracking-[0.3em] mb-12 block font-medium"
        >
          Start Serving
        </motion.span>

        <div className="mb-12">
          {["Testnet is live.", "Deposit. Borrow.", "Earn. Start", "Building."].map((line, index) => (
            <div key={index} className="overflow-hidden">
              <motion.h2
                initial={{ y: 80, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ 
                  duration: 0.7, 
                  delay: 0.1 * index,
                  ease: [0.22, 1, 0.36, 1]
                }}
                className="text-4xl md:text-6xl lg:text-7xl font-bold leading-[1.05]"
              >
                {line}
              </motion.h2>
            </div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <Button variant="hero" size="lg" className="group">
            <span>Launch App</span>
            <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Button>
          <Button variant="outline" size="lg">
            Read Docs
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.7 }}
          className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto"
        >
          {[
            { title: "Deploy from your wallet", link: "Read Docs", href: "#" },
            { title: "Monitor your positions", link: "Dashboard", href: "#" },
          ].map((item, index) => (
            <motion.div
              key={item.title}
              whileHover={{ y: -4, borderColor: "hsl(330, 86%, 65%)" }}
              className="bg-card border border-border p-8 text-left transition-all duration-300"
            >
              <h3 className="text-xl font-bold mb-3">{item.title}</h3>
              <a href={item.href} className="text-primary text-sm uppercase tracking-[0.2em] hover:underline font-medium">
                {item.link}
              </a>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

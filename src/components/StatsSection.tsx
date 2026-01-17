import { motion, useInView } from "framer-motion";
import { useRef, useState, useEffect } from "react";

const stats = [
  { value: 0, prefix: "$", suffix: "", label: "Total Value Locked" },
  { value: 0, prefix: "", suffix: "", label: "Active Loans" },
  { value: 0, prefix: "", suffix: "%", label: "Current APR" },
  { value: 8, prefix: "", suffix: "+", label: "Supported Chains" },
];

const AnimatedNumber = ({ value, prefix, suffix, inView }: { value: number; prefix: string; suffix: string; inView: boolean }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (inView && value > 0) {
      const duration = 2000;
      const steps = 60;
      const increment = value / steps;
      let current = 0;

      const timer = setInterval(() => {
        current += increment;
        if (current >= value) {
          setDisplayValue(value);
          clearInterval(timer);
        } else {
          setDisplayValue(Math.floor(current));
        }
      }, duration / steps);

      return () => clearInterval(timer);
    }
  }, [value, inView]);

  return (
    <span className="text-5xl md:text-7xl font-bold text-gradient">
      {prefix}{displayValue}{suffix}
    </span>
  );
};

export const StatsSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section ref={ref} className="py-32 border-y border-border bg-card">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-12 md:gap-16">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ 
                duration: 0.6, 
                delay: 0.15 * index,
                ease: [0.22, 1, 0.36, 1]
              }}
              className="text-center"
            >
              <AnimatedNumber 
                value={stat.value} 
                prefix={stat.prefix} 
                suffix={stat.suffix} 
                inView={isInView} 
              />
              <p className="text-muted-foreground text-sm uppercase tracking-[0.2em] mt-4 font-medium">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
